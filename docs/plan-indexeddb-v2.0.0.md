# Plan de implementación — IndexedDB + API split (v2.0.0)

> **Rama:** `v2.0.0` (base: `v1.9.2` @ `20fc529`)
> **Estado:** plan aprobado, pendiente de ejecución
> **Alcance:** migración del almacenamiento de auditorías a IndexedDB y división
> del POST de auditoría en 4 endpoints independientes.

---

## 1. Problema

La app almacena todo en `localStorage` (~5 MB de cuota por origen). La causa raíz
no es sólo la cuota, sino el **patrón de escritura**:

- Las fotos se guardan como **base64** dentro del registro
  (`NewAuditoriaPage.jsx:1042-1055` → `fileToBase64`, `functions.js:231`)
  → +33% de tamaño sobre el binario original.
- El array `auditoria` se **re-serializa completo** en cada guardar, borrar o
  marcar `sync` (`functions.js:523`, `AuditoriaRealizadaCard.jsx:172`).
  Con 20 MB de fotos, ese `JSON.stringify` + `setItem` puede lanzar
  `QuotaExceededError`.
- **Ningún `setItem` está protegido con `try/catch`**: el error aborta el
  `onSubmit` y el registro se pierde en silencio (el `toast.success` de
  `NewAuditoriaPage.jsx:237` nunca se muestra).
- La clave `data` (`functions.js:301`) duplica los 7 arrays que además se
  guardan por separado → ~2× de redundancia.
- 7 claves write-only (`data`, `epp`, `peligro_categoria`, `peligro`,
  `evaluacion_estado`, `evaluacion_pregunta_tipo`, `cargo`) consumen cuota sin
  leerse nunca.

### Objetivos

1. Eliminar la pérdida silenciosa de datos por cuota.
2. Evitar la re-serialización completa del array en cada operación.
3. Habilitar el envío incremental (respuesta/tarea/imagen por separado) con
   idempotencia.
4. Reducir el payload de las imágenes (base64 → binario).

---

## 2. Decisiones

| Decisión | Valor |
|---|---|
| Rama | `v2.0.0` desde `v1.9.2` |
| Almacenamiento | IndexedDB (`idb`) para registros, respuestas, tareas e imágenes |
| Catálogos + config | Se **mantienen** en `localStorage` (síncronos, bajo volumen) |
| Migración | Solo `auditoria`; idempotente; no borra el origen si algo falla |
| Cuasi-accidentes | **No se migran** — el módulo fue eliminado en la rama (`functions.js:170`) |
| Poda de imágenes | **Implementada pero diferida** tras `PRUNE_IMAGES_AFTER_SYNC` |
| Sincronización | Secuencial: auditoría → respuestas → tareas → imágenes |
| Idempotencia | UUID propio por respuesta, tarea e imagen |
| Imágenes | `multipart/form-data` binario, 1 POST por imagen |
| Autenticación | `Authorization: <userToken>` en los 4 POST (hoy `apiAuditoriaPost` lo omite) |
| Logout | Borra `localStorage` **+** IndexedDB |
| `workbox-background-sync` | Se mantiene instalado (sin cambios) |

### Catálogos que permanecen en `localStorage`

`config`, `trabajador`, `sucursal`, `faena`, `area`, `subarea`, `lugar`,
`cargo`, `herramienta`, `equipo`, `maquinaria`, `transporte`, `instalacion`,
`equipo_emergencia`, `evaluacion`, `evaluacion_tipo`,
`evaluacion_especifica_categoria`, `todo_criticidad`.

---

## 3. Modelo de datos (IndexedDB)

Cuatro object stores, definidos en `src/functions/storage.js`.

| Store | keyPath | Índices | Campos |
|---|---|---|---|
| `registros` | `uuid` | `empresa_id` | `uuid`, `empresa_id`, `sync`, `server_id`, `fecha`, `respuestas_enviadas`, `tareas_enviadas`, `imagenes_enviadas`, `payload` |
| `respuestas` | `uuid` | `auditoria_uuid` | `uuid`, `auditoria_uuid`, `pregunta_id`, `respuesta`, `observacion`, `enviado` |
| `tareas` | `uuid` | `auditoria_uuid` | `uuid`, `auditoria_uuid`, `pregunta_id`, `tarea`, `descripcion`, `supervisor_id`, `responsable_id`, `criticidad_id`, `fecha_cierre`, `enviado` |
| `imagenes` | `uuid` | `auditoria_uuid` | `uuid`, `auditoria_uuid`, `blob`, `name`, `type`, `size`, `enviado` |

`payload` contiene el objeto de auditoría **sin** `respuestas`, `tareas` ni
`imagenes`.

> No existe el campo `tipo`: el módulo de cuasi-accidentes fue eliminado de la
> rama, por lo que sólo hay un tipo de registro.

### API del módulo `storage.js`

```
initStorageDB()                     // abre la DB y crea los object stores
migrateLocalStorageToIDB()          // migración one-time (Fase 4)

getRegistros(empresa_id)            // async
getRegistro(uuid)                   // async
saveRegistro(registro)              // async
setSyncRegistro(uuid, sync, server_id)  // async
deleteRegistro(uuid)                // async — cascade a respuestas/tareas/imágenes

getRespuestas(auditoria_uuid)       // async
saveRespuesta(respuesta)            // async
markRespuestaEnviada(uuid)          // async

getTareas(auditoria_uuid)           // async
saveTarea(tarea)                    // async
markTareaEnviada(uuid)              // async

getImagenes(auditoria_uuid)         // async
saveImagenes(auditoria_uuid, files) // async
markImagenEnviada(uuid)             // async
deleteImagenes(auditoria_uuid)      // async — usado por la poda

clearStorageDB()                    // logout
estimarUso()                        // navigator.storage.estimate()
```

---

## 4. Contrato API

Se divide el POST monolítico actual (`POST /api/app/auditoria/` con todo el
payload) en 4 endpoints. Se conserva el prefijo `/api/app/` del resto de la app.

| Método | Endpoint | Contenido |
|---|---|---|
| POST | `/api/app/auditoria/` | Datos de la auditoría. **Sin** `respuestas`, `tareas` ni `imagenes`. |
| POST | `/api/app/auditoria/<int:id_auditoria>/respuesta/` | Una respuesta (`uuid`, `pregunta_id`, `respuesta`, `observacion`) |
| POST | `/api/app/auditoria/<int:id_auditoria>/tarea` | Una tarea (`uuid`, `pregunta_id`, `tarea`, `descripcion`, `supervisor_id`, `responsable_id`, `criticidad_id`, `fecha_cierre`) |
| POST | `/api/app/auditoria/<int:id_auditoria>/imagen` | Una imagen: `multipart/form-data` con el archivo binario + `uuid` |

Todos los POST incluyen `Authorization: <userToken>` (el token en crudo, el mismo
formato que usan el resto de las llamadas — ver §8.1).

El `id_auditoria` es la clave ajena devuelta por el POST de la auditoría, por lo
que el flujo es **secuencial**: la auditoría debe syncearse primero.

Cada item lleva su propio `uuid` para garantizar la idempotencia en el backend:
un reintento no debe duplicar respuestas, tareas ni imágenes.

> **La especificación completa para el backend**, con los bodies de ejemplo, las
> reglas de idempotencia, los modelos Django, la configuración de S3, el checklist
> de implementación y la secuencia de prueba con `curl`, está en
> **[`contrato-api-auditoria-v2.0.0.md`](./contrato-api-auditoria-v2.0.0.md)**.

---

## 5. Fases de implementación

### Fase 0 — Preparación
- `git checkout -b v2.0.0` desde `v1.9.2`.
- `npm install idb@^8.0.3` → sube a `dependencies` (hoy v8.0.3 está en
  `node_modules` pero *extraneous*, sólo por hoisting de `workbox`).
- `uuid` ya está declarado (`package.json:24`) → no tocar.
- `package.json` version **no** se modifica en la rama: el bump a `2.0.0` va en
  el commit de release, siguiendo la convención de `7cea884` (actualiza
  `package.json` **y** `package-lock.json`).

### Fase 1 — `src/functions/constants.js` (nuevo)
```js
export const PRUNE_IMAGES_AFTER_SYNC = false;
```
Único punto de activación de la poda. Ver sección 6.

### Fase 2 — `src/functions/storage.js` (nuevo)
Wrapper sobre `idb` con los 4 object stores y la API de la sección 3.

### Fase 3 — Migración one-time
`migrateLocalStorageToIDB()`:
1. Lee `localStorage.getItem('auditoria')`.
2. Por cada registro separa `respuestas`/`tareas` a sus stores y convierte los
   `base64` de `imagenes` a `Blob` (`fetch(dataUri).then(r => r.blob())`).
3. Genera los UUID que falten en respuestas, tareas e imágenes.
4. **Sólo** borra el origen (`localStorage.removeItem('auditoria')`) si todas las
   escrituras son exitosas; en caso contrario el origen se conserva para
   reintentar. Flag `sfti_migrated_v2` en `localStorage` la hace idempotente.
5. `cuasiaccidente` no se migra.

### Fase 4 — API (`src/functions/api.js`)
```js
apiAuditoriaPost(serverUrl, data)                // POST /api/app/auditoria/
apiRespuestaPost(serverUrl, idAuditoria, data)   // POST /api/app/auditoria/<id>/respuesta/
apiTareaPost(serverUrl, idAuditoria, data)       // POST /api/app/auditoria/<id>/tarea
apiImagenPost(serverUrl, idAuditoria, formData)  // POST /api/app/auditoria/<id>/imagen
```
- Los 4 con `Authorization: <userToken>`. Hoy `apiAuditoriaPost` (`api.js:182`) lo
  omite → se corrige.
- `apiImagenPost` usa `FormData` y **no** setea `Content-Type` (el browser
  añade el boundary).

### Fase 5 — `src/functions/sync.js` (nuevo)
`syncAuditoriaCompleta(uuid)`:
1. `POST /auditoria/` → guarda `server_id`; deja `respuestas_enviadas`,
   `tareas_enviadas` e `imagenes_enviadas` en `false`.
2. Por cada respuesta con `enviado === false` → `POST /respuesta/` →
   `markRespuestaEnviada`.
3. Por cada tarea con `enviado === false` → `POST /tarea/` → `markTareaEnviada`.
4. Por cada imagen con `enviado === false` → `POST /imagen/` (FormData) →
   `markImagenEnviada`.
5. Todo OK → `sync = true` → **poda condicionada** (ver sección 7).

Los flags por item permiten reanudar un envío fallido sin duplicar.

### Fase 6 — Capa de datos async (`src/functions/functions.js`)
| Función | Línea actual | Cambio |
|---|---|---|
| `initializeStorage` | `functions.js:75` | → **async** (debe completar la migración antes de los conteos) |
| `getAllAuditoriaFromStorage` | `functions.js:488` | → **async** |
| `getAuditoriaFromStorage` | `functions.js:494` | → **async**; re-ensambla respuestas + tareas + imágenes |
| `updateSyncAuditoria` | `functions.js:523` | → **async** |

`getAuditoriaFromStorage` re-ensambla los items para no romper la lógica de
`AuditoriaRealizadaCard.jsx:97` ni de `ViewAuditoriaRealizadaPage.jsx:400`.

### Fase 7 — Call sites

| Archivo | Línea | Cambio |
|---|---|---|
| `HomePage.jsx` | 64 | `await initializeStorage()` |
| `HomePage.jsx` | 70-71 | `await count...()` |
| `HomePage.jsx` | 116, 122 | conteos desde IndexedDB (no `localStorage`) |
| `HomePage.jsx` | 110-113 | `handleLogout` → `await clearStorageDB()` + `localStorage.clear()` |
| `EmpresaPage.jsx` | 56 | `localStorage.clear()` → también `clearStorageDB()` |
| `ListAuditoriaRealizadaPage.jsx` | 28 | `await getAllAuditoriaFromStorage(...)` |
| `ViewAuditoriaRealizadaPage.jsx` | 33 | `await getAuditoriaFromStorage(uuid)` |
| `AuditoriaRealizadaCard.jsx` | 144, 164 | `await updateSyncAuditoria(...)` |
| `AuditoriaRealizadaCard.jsx` | 172-180 | `await deleteRegistro(uuid)` (cascade) |
| `NewAuditoriaPage.jsx` | 234-236 | `await saveRegistro` + `saveRespuestas` + `saveTareas` + `saveImagenes` |
| `NewAuditoriaPage.jsx` | 245-268 | → `syncAuditoriaCompleta(uuid)` |

`NewAuditoriaPage.jsx:118-142` (los 13 catálogos) **no cambia**: siguen en
`localStorage` y se leen de forma síncrona.

### Fase 8 — Imágenes
- `NewAuditoriaPage.jsx:1042-1055` → guarda el `File` directo (sin `base64`, sin
  `createObjectURL` persistido). El preview usa un object URL temporal con
  `revokeObjectURL` al desmontar.
- `ViewAuditoriaRealizadaPage.jsx:400, 422-423` → resuelve el `Blob` a
  `URL.createObjectURL` con cleanup. `imagen?.base64 || imagen?.url` →
  `imagen?.url`.
- `fileToBase64` (`functions.js:231`) queda sólo para la migración
  base64 → Blob.

### Fase 9 — Correcciones colaterales
1. **`try/catch` + `toast.error` en toda escritura.** Hoy
   `NewAuditoriaPage.jsx:236` puede lanzar `QuotaExceededError` fuera de un
   `try/catch` → el registro se pierde en silencio.
2. **Eliminar claves write-only** (verificado: 0 lecturas reales): `data`,
   `epp`, `peligro_categoria`, `peligro`, `evaluacion_estado`,
   `evaluacion_pregunta_tipo`, `cargo` → borrar sus `setItem` en `updateData()`.
   **Se mantienen** `evaluacion_tipo` y `evaluacion_especifica_categoria`: el
   buscador de auditorías disponibles los usa
   (`ListAuditoriaDisponiblePage.jsx:57-58`).
3. **Inicializar `subarea`** + guarda `|| []` en `NewAuditoriaPage.jsx:128`.
   Hoy `JSON.parse(null)` devuelve `null` y `options={subAreas}` (`:883`) falla
   si `updateData()` no ha poblado la clave.
4. **Documentar** `trabajador` y `evaluacion` como catálogos de tamaño
   potencialmente grande → candidatos a IndexedDB en una iteración futura.

### Fase 10 — Verificación
- `npm run build` (el ESLint de CRA corre implícitamente; el repo no tiene
  script `lint` ni `typecheck`).
- `npm test`:
  - `src/functions/storage.test.js` — 11 tests sobre la capa de persistencia
    (CRUD, filtro por `empresa_id`, cascade de borrado, poda de imágenes,
    migración e idempotencia). Usa `fake-indexeddb` porque jsdom no implementa
    IndexedDB.
  - `src/App.test.js` — smoke test de render. El test original (boilerplate de
    CRA, `getByText(/learn react/i)`) estaba roto y además la suite no
    siquiera arrancaba: MUI v5 resuelve sus subpaths a ESM y Jest no lo
    transformaba. Se corrigió con `moduleNameMapper` en el bloque `jest` de
    `package.json`:
    ```json
    "jest": {
        "moduleNameMapper": {
            "^@mui/material/(.*)$": "<rootDir>/node_modules/@mui/material/node/$1"
        }
    }
    ```
- Prueba manual:
  1. Guardar una auditoría con 3 fotos de 2 MB → verificar que no hay error de
     cuota.
  2. Recargar → los datos persisten.
  3. Ver la auditoría → las imágenes se muestran.
  4. Sincronizar → se observan N requests con `Authorization` (1 auditoría +
     N respuestas + N tareas + N imágenes).
  5. Confirmar que **no** se poda (bandera en `false`).
  6. Logout → IndexedDB queda vacío.
- Test de la poda antes de activar la bandera: invocar `deleteImagenes(uuid)`
  manualmente y comprobar que borra sólo las imágenes de ese registro.

---

## 6. Poda de imágenes — implementada pero diferida

La **capacidad** queda implementada y testeable; lo único diferido es su
invocación en el flujo de sync.

`src/functions/storage.js`:
```js
export const deleteImagenes = async (auditoria_uuid) => {
    // borra todas las imágenes de ese registro del store 'imagenes'
};
```

`src/functions/sync.js`:
```js
if (PRUNE_IMAGES_AFTER_SYNC) {
    await deleteImagenes(uuid);
}
```

`deleteImagenes` se usa además en el cascade de `deleteRegistro(uuid)`
(borrado manual del usuario), que **sí** se ejecuta siempre, sin bandera.

**Para activarla** cuando el backend persista imágenes: cambiar
`PRUNE_IMAGES_AFTER_SYNC` a `true` en `src/functions/constants.js`.

---

## 7. Limitación conocida durante la ventana de pruebas

Con la bandera en `false`:

- Las imágenes de las auditorías **sincronizadas** se quedan en IndexedDB.
- El botón "Eliminar" sigue oculto para los registros sincronizados
  (`AuditoriaRealizadaCard.jsx:332`), por lo que **no hay forma de liberar ese
  espacio desde la UI** durante este período.
- Es tolerable: la cuota de IndexedDB es de GBs, no de MBs (a diferencia de los
  ~5 MB de `localStorage`), que era el problema original.
- Se resuelve al activar la bandera.

---

## 8. Nota sobre el backend

El backend con los 4 endpoints split **aún no existe**. Hasta que se implemente,
la app **no podrá sincronizar** contra el servidor actual. El guardado local en
IndexedDB sí funciona y ya no pierde datos por cuota.

La especificación que debe implementar el equipo backend está en
**[`contrato-api-auditoria-v2.0.0.md`](./contrato-api-auditoria-v2.0.0.md)**.

Resumen de lo que hay que hacer de ese lado:

- **Crear** `POST /api/app/auditoria/<int:id>/respuesta/`, `.../tarea` y
  `.../imagen`.
- **Adaptar** `POST /api/app/auditoria/` para que `respuestas`, `tareas` e
  `imagenes` sean opcionales (la v2.0.0 ya no los manda inline, pero la v1.9.2
  sí) y para que el `uuid` de la auditoría sea único.
- Las imágenes van a un **bucket de S3**.

### 8.1 Desviación respecto del plan: header de autenticación

El plan indicaba `Authorization: Bearer <token>`. La app ya envía el token
**crudo** (`Authorization: <token>`), que es el formato que espera el backend
actual. Como `apiAuditoriaPost` y `apiCuasiAccidentePost` no enviaban ningún
header `Authorization`, se reutilizó `getApiHeaders()` —la misma fuente que usan
el resto de las llamadas— en lugar de inventar un prefijo `Bearer` que rompería
la autenticación.

### 8.2 Desviación: `initializeStorage()` es async

`initializeStorage()` pasó a ser `async` porque la migración a IndexedDB lo es.
En `HomePage` se encadena con `.then()` para que los contadores se calculen
**después** de la migración; de lo contrario se leería la base antes de que
termine.

---

## 9. Checklist de commits

- `feat(storage): agregar persistencia en IndexedDB con idb`
- `feat(storage): migrar auditorías de localStorage a IndexedDB`
- `feat(api): dividir el POST de auditoría en endpoints por recurso`
- `feat(sync): agregar sincronización secuencial con estado por item`
- `refactor(storage): migrar call sites de auditorías a la capa async`
- `fix(storage): proteger escrituras contra errores de cuota`
- `chore(storage): eliminar claves de localStorage sin uso`
