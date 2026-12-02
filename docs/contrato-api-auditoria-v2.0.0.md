# Contrato de API — Auditorías (v2.0.0)

> **Destinatario:** equipo backend (Django REST Framework)
> **Emisor:** app SFTI, rama `v2.0.0`
> **Motivo:** la app v2.0.0 divide el envío de una auditoría en 4 endpoints para
> poder persistir imágenes en S3 y reintentar de forma granular.

---

## 1. TL;DR

Hay que **crear 3 endpoints nuevos** y **adaptar 1 existente**. El resto de la API
no se toca.

| # | Método | Endpoint | Acción |
|---|---|---|---|
| 1 | POST | `/api/app/auditoria/` | **Adaptar** — ya existe |
| 2 | POST | `/api/app/auditoria/<int:id_auditoria>/respuesta/` | **Crear** |
| 3 | POST | `/api/app/auditoria/<int:id_auditoria>/tarea` | **Crear** |
| 4 | POST | `/api/app/auditoria/<int:id_auditoria>/imagen` | **Crear** |

Debe seguir funcionando **sin cambios** la app v1.9.2, que sigue usando el POST
monolítico del endpoint 1.

---

## 2. Autenticación

Todos los endpoints usan el mismo esquema que el resto de la API actual:

```http
Authorization: <token en crudo>
```

- El token se obtiene en `POST /api/user/token/` → `{"token": "..."}`.
- Se envía **tal cual, sin prefijo** `Bearer` ni `Token`. Es el mismo formato que
  ya usan los GET que hoy funcionan: **no cambiarlo**.
- Los endpoints JSON llevan además `Content-Type: application/json`.
- El endpoint de imagen **no** lleva `Content-Type`: el navegador define el
  `boundary` del `multipart/form-data`.

---

## 3. Los endpoints

### 3.1 `POST /api/app/auditoria/` — adaptar el existente

Crea una auditoría. La app v2.0.0 envía **sólo la auditoría**; los hijos
(respuestas, tareas e imágenes) van por separado.

**Body (JSON)**

```json
{
  "uuid": "b3f1c0de-4a56-4b2e-9c3d-1f2e3d4c5b6a",
  "user_id": 12,
  "empresa_id": 3,
  "evaluacion_id": 45,
  "fecha": "2026-12-02T15:04:05.000Z",
  "realizador_id": 7,
  "realizador": "Nombre Apellido",

  "sucursal_id": null,
  "faena_id": null,
  "subarea_id": null,
  "lugar_id": null,
  "contratista_id": null,
  "trabajador_id": null,
  "herramienta_id": null,
  "equipo_id": null,
  "maquinaria_id": null,
  "transporte_id": null,
  "instalacion_id": null,
  "equipo_emergencia_id": null,
  "operador_id": null,
  "servidor_id": null,

  "sucursal": null,
  "faena": "Faena Norte",
  "subarea": "Subárea A",
  "lugar": "Zona 3",
  "contratista": null,
  "trabajador": "Nombre Trabajador",
  "herramienta": null,
  "equipo": null,
  "maquinaria": null,
  "transporte": null,
  "instalacion": null,
  "equipo_emergencia": null,
  "operador": null,

  "observaciones": "Texto libre de la auditoría.",
  "sync": false,
  "server_id": null
}
```

**Respuesta** — `200` o `201`

```json
{ "status": true, "id": 1234 }
```

- `id` es la PK de la auditoría. Es el valor que la app usa después en las URLs
  anidadas (`<int:id_auditoria>`).
- Si `status` es `false`, la app **aborta toda** la sincronización y reintenta
  más tarde.

**Idempotencia a nivel de auditoría**

El campo `uuid` es `unique` en el modelo. Si ya existe una auditoría con ese
`uuid`, se devuelve la existente y **no** se crea un duplicado:

```json
{ "status": true, "id": 1234 }
```

**Cambios requeridos en el serializer actual**

1. `respuestas`, `tareas` e `imagenes` deben volverse **nested write-only
   opcionales**. Hoy la app v1.9.2 los manda y la v2.0.0 ya no: si el serializer
   los exige, el POST de la v2.0.0 devuelve `400`.
2. Mantener la respuesta `{status, id}` — la app v1.9.2 ya la parsea así y no
   puede cambiar.

---

### 3.2 `POST /api/app/auditoria/<int:id_auditoria>/respuesta/` — nuevo

Crea **una** respuesta. La app envía una request por respuesta.

**Body (JSON)**

```json
{
  "uuid": "a7c9e1f2-3333-4444-5555-666677778888",
  "pregunta_id": 123,
  "respuesta": 1,
  "observacion": "Se observan elementos sueltos en el sector."
}
```

| Campo | Tipo | Notas |
|---|---|---|
| `uuid` | string | idempotencia (ver §5) |
| `pregunta_id` | int | ID de la pregunta de la plantilla de evaluación |
| `respuesta` | int | ver tabla abajo |
| `observacion` | string | puede llegar como `""` |

**Valores de `respuesta`**

| Valor | Significado |
|---|---|
| `1` | Cumple |
| `2` | No cumple |
| `3` | Corrección |
| `0` | N/A (no aplica) |

**Respuesta** — `200` o `201`

```json
{ "status": true, "id": 5678 }
```

> El padre **no** viene en el body: se toma del `id_auditoria` de la URL.

---

### 3.3 `POST /api/app/auditoria/<int:id_auditoria>/tarea` — nuevo

Crea **una** tarea correctiva.

**Body (JSON)**

```json
{
  "uuid": "e5f2a3b4-7777-8888-9999-aaaabbbbcccc",
  "pregunta_id": 123,
  "tarea": "Reparar la instalación",
  "descripcion": "Detail de la tarea correctiva.",
  "supervisor_id": 12,
  "responsable_id": 34,
  "criticidad_id": 2,
  "fecha_cierre": "2026-12-31"
}
```

| Campo | Tipo | Notas |
|---|---|---|
| `uuid` | string | idempotencia |
| `pregunta_id` | int | pregunta sobre la que se genera la tarea |
| `tarea` | string | texto de la tarea |
| `descripcion` | string | detalle |
| `supervisor_id` | int \| null | ID del catálogo `trabajador` |
| `responsable_id` | int \| null | ID del catálogo `trabajador` |
| `criticidad_id` | int \| null | ID del catálogo `todo_criticidad` |
| `fecha_cierre` | string \| null | `YYYY-MM-DD` |

**Respuesta** — `200` o `201`

```json
{ "status": true, "id": 9012 }
```

> Esta URL **no lleva slash final** en la app. Aceptar ambas formas es más
> robusto.

---

### 3.4 `POST /api/app/auditoria/<int:id_auditoria>/imagen` — nuevo

Crea **una** imagen. La app envía una request por imagen.

**Body (`multipart/form-data`)**

| Campo | Tipo | Notas |
|---|---|---|
| `uuid` | texto | idempotencia |
| `name` | texto | nombre original del archivo, ej. `foto.jpg` |
| `type` | texto | MIME, ej. `image/jpeg` |
| `size` | texto | tamaño en bytes — **llega como string**, castear a `int` |
| `imagen` | archivo | **el binario**, no base64 |

**Respuesta** — `200` o `201`

```json
{ "status": true, "id": 34567 }
```

---

## 4. Compatibilidad con v1.9.2

La app v1.9.2 sigue en campo y sigue usando el POST monolítico del endpoint 3.1.
El mismo serializer debe atender los dos caminos.

### 4.1 Formas de cada item según la versión

| Item | v1.9.2 (monolítico, dentro del JSON) | v2.0.0 (endpoint propio) |
|---|---|---|
| `respuestas[]` | `{pregunta_id, respuesta, observacion}` — **sin uuid** | `{uuid, pregunta_id, respuesta, observacion}` |
| `tareas[]` | `{pregunta_id, tarea, descripcion, supervisor_id, responsable_id, criticidad_id, fecha_cierre}` — **sin uuid** | `{uuid, ...}` |
| `imagenes[]` | `{name, type, size, url, base64}` — **sin uuid** | `multipart` con `uuid`, `name`, `type`, `size`, `imagen` |

### 4.2 Regla del serializer dual

- `respuestas`, `tareas` e `imagenes` son **nested write-only opcionales**.
- Si vienen en el body → se crean anidados (camino v1.9.2).
- Si no vienen → se crea sólo la auditoría (camino v2.0.0).
- El campo `uuid` de cada serializer anidado debe ser **opcional en la entrada**
  (el backend lo genera cuando no viene) y **siempre presente en la salida**.
- El `uuid` de la **auditoría** sí lo mandan ambas versiones → `unique`.

---

## 5. Idempotencia

Es el punto más importante del contrato. La app guarda en el dispositivo el
estado `enviado` de cada item: si una request falla a mitad del envío, reintenta
**sólo los items pendientes**, reutilizando el mismo `uuid`.

Reglas:

1. `uuid` es `unique` en `Respuesta`, `Tarea` e `Imagen`.
2. Si el `uuid` ya existe **y pertenece a la misma auditoría** → responder
   `200 {"status": true, "id": <id existente>}`. **Nunca** `400`, nunca duplicar.
3. Si el `uuid` ya existe **pero pertenece a otra auditoría** → `409`.
4. El cliente acepta `200` y `201` como éxito. Cualquier otro código se trata
   como fallo y el item queda pendiente para el próximo reintento.

| Código | Efecto en la app |
|---|---|
| `200`, `201` | item marcado como enviado |
| `400`, `403`, `404`, `409`, `5xx`, timeout | item **queda pendiente** y se reintenta |

---

## 6. Imágenes en S3

Con `django-storages` + `boto3`, usando el storage backend por defecto (S3).

### 6.1 Modelo

```python
class Imagen(models.Model):
    uuid = models.UUIDField(unique=True)
    auditoria = models.ForeignKey(Auditoria, related_name='imagenes', on_delete=models.CASCADE)
    archivo = models.FileField(upload_to='auditorias/%Y/%m/')
    nombre = models.CharField(max_length=255)
    mime = models.CharField(max_length=100)
    tamano = models.PositiveIntegerField()
```

- `FileField` en vez de `ImageField` si no se quiere depender de Pillow para
  validar la imagen. La app ya restringe la selección a `accept="image/*"`.
- `archivo` guarda la **key** de S3, no la URL. Con `default_storage` = S3, DRF
  expone la URL vía `request.build_absolute_uri(imagen.archivo.url)`.

### 6.2 Clave en S3

```
auditorias/{empresa_id}/{auditoria_id}/{uuid}_{nombre_original}
```

El `uuid` garantiza que dos reintentos del mismo item no generen claves
distintas.

### 6.3 Los dos caminos de entrada

| Origen | Qué llega | Qué hacer |
|---|---|---|
| Endpoint v2.0.0 (§3.4) | `multipart/form-data` con el binario en `imagen` | `archivo = request.FILES['imagen']` → `save()` |
| POST monolítico v1.9.2 | `imagenes[].base64` con un data-URI `data:image/jpeg;base64,...` | decodificar a bytes y guardar como `ContentFile` |

Para el camino legacy:

```python
import base64, binascii
from django.core.files.base import ContentFile

def base64_a_content_file(data_uri, nombre):
    # "data:image/jpeg;base64,XXXX" -> bytes
    try:
        _, b64 = data_uri.split(',', 1)
        return ContentFile(base64.b64decode(b64), name=nombre)
    except (ValueError, binascii.Error):
        return None
```

> El campo `url` del item legacy es un `blob:` URL que **no** sirve: descartarlo.

---

## 7. Modelos Django sugeridos

```python
class Auditoria(models.Model):
    uuid = models.UUIDField(unique=True, default=uuid.uuid4)
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    evaluacion = models.ForeignKey(Evaluacion, on_delete=models.PROTECT)
    fecha = models.DateTimeField()
    realizador = models.CharField(max_length=255)
    realizador_id = models.IntegerField(null=True, blank=True)
    # ... los *_id como ForeignKey nullable
    observaciones = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Respuesta(models.Model):
    uuid = models.UUIDField(unique=True)
    auditoria = models.ForeignKey(Auditoria, related_name='respuestas', on_delete=models.CASCADE)
    pregunta = models.ForeignKey(Pregunta, on_delete=models.PROTECT)
    respuesta = models.IntegerField()          # 0..3
    observacion = models.TextField(blank=True)


class Tarea(models.Model):
    uuid = models.UUIDField(unique=True)
    auditoria = models.ForeignKey(Auditoria, related_name='tareas', on_delete=models.CASCADE)
    pregunta = models.ForeignKey(Pregunta, on_delete=models.PROTECT)
    tarea = models.TextField()
    descripcion = models.TextField(blank=True)
    supervisor = models.ForeignKey(Trabajador, null=True, blank=True, on_delete=models.SET_NULL)
    responsable = models.ForeignKey(Trabajador, null=True, blank=True, on_delete=models.SET_NULL)
    criticidad = models.ForeignKey(Criticidad, null=True, blank=True, on_delete=models.SET_NULL)
    fecha_cierre = models.DateField(null=True, blank=True)


class Imagen(models.Model):
    uuid = models.UUIDField(unique=True)
    auditoria = models.ForeignKey(Auditoria, related_name='imagenes', on_delete=models.CASCADE)
    archivo = models.FileField(upload_to='auditorias/%Y/%m/')
    nombre = models.CharField(max_length=255)
    mime = models.CharField(max_length=100)
    tamano = models.PositiveIntegerField()
```

---

## 8. Seguridad

`id_auditoria` debe pertenecer a una empresa a la que el usuario autenticado
tenga acceso (se puede resolver con `empresa_id` del body de la auditoría o con
las unidades del usuario). Si no → `403`.

Sin esta validación, cualquier cliente autenticado podría escribir respuestas y
tareas en la auditoría de otra empresa.

---

## 9. Checklist de implementación backend

- [ ] `POST /api/app/auditoria/`: hacer `respuestas`, `tareas` e `imagenes`
      write-only opcionales en el serializer de entrada.
- [ ] `POST /api/app/auditoria/`: mantener la respuesta `{status, id}`.
- [ ] `POST /api/app/auditoria/`: `uuid` unique en el modelo `Auditoria`; si
      existe, devolver el `id` existente en lugar de crear otro.
- [ ] Crear el serializer anidado de respuestas, con `uuid` opcional en la
      entrada.
- [ ] Crear el serializer anidado de tareas, con `uuid` opcional en la entrada.
- [ ] Crear el serializer anidado de imágenes, con `uuid` opcional en la entrada
      y decodificación de `base64` cuando venga en el camino legacy.
- [ ] Endpoint `.../respuesta/` → `201` con el objeto creado.
- [ ] Endpoint `.../tarea` → `201` con el objeto creado.
- [ ] Endpoint `.../imagen` → parser de `multipart/form-data`, `size` a `int`,
      subida a S3.
- [ ] `uuid` unique en `Respuesta`, `Tarea` e `Imagen` + manejo de duplicados
      (§5).
- [ ] Validación de pertenencia de la auditoría a la empresa del usuario (§8).
- [ ] Configurar `django-storages` + `boto3` con el bucket destino.
- [ ] Probar la secuencia de §10.

---

## 10. Prueba de humo

```bash
BASE=https://servidor
TOKEN=$(curl -s -X POST $BASE/api/user/token/ -H 'Content-Type: application/json' \
  -d '{"username":"usuario","password":"clave"}' | jq -r .token)

AUTH="Authorization: $TOKEN"

# 1. Auditoría
AUD=$(curl -s -X POST $BASE/api/app/auditoria/ -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"uuid":"11111111-1111-1111-1111-111111111111","empresa_id":3,"evaluacion_id":45,
 "fecha":"2026-12-02T15:04:05.000Z","realizador":"Test","observaciones":""}')
ID=$(echo "$AUD" | jq -r .id)
echo "auditoria id = $ID"

# 2. Respuesta
curl -s -X POST $BASE/api/app/auditoria/$ID/respuesta/ -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"uuid":"22222222-2222-2222-2222-222222222222","pregunta_id":123,"respuesta":1,"observacion":""}'

# 3. Tarea
curl -s -X POST $BASE/api/app/auditoria/$ID/tarea -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"uuid":"33333333-3333-3333-3333-333333333333","pregunta_id":123,"tarea":"Tarea",
 "descripcion":"Detalle","supervisor_id":null,"responsable_id":null,
 "criticidad_id":null,"fecha_cierre":null}'

# 4. Imagen
curl -s -X POST $BASE/api/app/auditoria/$ID/imagen -H "$AUTH" \
  -F uuid=44444444-4444-4444-4444-444444444444 \
  -F name=foto.jpg -F type=image/jpeg -F size=12345 -F imagen=@foto.jpg

# 5. Idempotencia: repetir el item 2 debe devolver el mismo id y no crear otro
curl -s -X POST $BASE/api/app/auditoria/$ID/respuesta/ -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"uuid":"22222222-2222-2222-2222-222222222222","pregunta_id":123,"respuesta":1,"observacion":""}'
# esperado: HTTP 200 con el mismo "id" que la primera llamada

# 6. Backwards compatible: el POST monolítico con items inline debe seguir funcionando
curl -s -X POST $BASE/api/app/auditoria/ -H "$AUTH" -H 'Content-Type: application/json' \
  -d '{"uuid":"55555555-5555-5555-5555-555555555555","empresa_id":3,"evaluacion_id":45,
 "fecha":"2026-12-02T15:04:05.000Z","realizador":"Test",
 "respuestas":[{"pregunta_id":123,"respuesta":1,"observacion":""}],
 "tareas":[{"pregunta_id":123,"tarea":"T","descripcion":"D","supervisor_id":null,
 "responsable_id":null,"criticidad_id":null,"fecha_cierre":null}],
 "imagenes":[{"name":"foto.jpg","type":"image/jpeg","size":12345,
 "base64":"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD..."}]}'
```

---

## 11. Endpoints que NO hay que crear ni modificar

| Endpoint | Estado |
|---|---|
| `GET /api/app/empresa/{empresaDni}/auditoria/check/?uuid=&evaluacion_id=&fecha=` | Ya existe. Debe seguir devolviendo `{id: N}` si la auditoría está, o `{}` / `404` si no. La app lo usa para reconciliar `sync` y `server_id`. |
| `GET /api/empresa/{empresaDni}/auditoria/?page_size=20` | Ya existe. La app no lo usa, pero no se toca. |
| `GET /api/app/sfti/data/` y los GET de catálogos | Ya existen. No se tocan. |
| `POST /api/app/cuasiaccidente/` | **Eliminado**: el módulo de cuasi-accidentes se quitó de la app. No se usa. |

---

## 12. Nota sobre la activación de la poda en la app

Mientras el backend no persista las imágenes, la app **no borra** sus imágenes
locales tras sincronizar (bandera `PRUNE_IMAGES_AFTER_SYNC` en
`src/functions/constants.js`). Al confirmar que el endpoint de imágenes guarda
correctamente en S3, se puede activar la bandera con un cambio de una línea en
la app.
