import {
    buildImagen,
    buildRegistro,
    buildRespuesta,
    buildTarea,
    clearStorageDB,
    deleteImagenes,
    deleteRegistro,
    getAllRegistros,
    getImagenes,
    getRegistro,
    getRegistros,
    getRespuestas,
    getTareas,
    markRespuestaEnviada,
    migrateLocalStorageToIDB,
    saveImagenes,
    saveRegistro,
    saveRespuesta,
    saveTarea,
    setSyncRegistro,
} from './storage';

const nuevaAuditoria = (overrides = {}) => ({
    uuid: 'uuid-1',
    empresa_id: 7,
    fecha: '2026-01-01T00:00:00.000Z',
    sync: false,
    server_id: null,
    realizador: 'Juan Pérez',
    evaluacion_id: 3,
    respuestas: [{pregunta_id: 1, respuesta: 1, observacion: 'ok'}],
    tareas: [{pregunta_id: 1, tarea: 'Corregir', descripcion: 'desc'}],
    imagenes: [],
    ...overrides,
});

beforeEach(async () => {
    localStorage.clear();
    await clearStorageDB();
});

describe('construcción de registros', () => {
    test('buildRegistro separa los hijos del payload', () => {
        const registro = buildRegistro(nuevaAuditoria());
        expect(registro.payload.respuestas).toBeUndefined();
        expect(registro.payload.tareas).toBeUndefined();
        expect(registro.payload.imagenes).toBeUndefined();
        expect(registro.payload.realizador).toBe('Juan Pérez');
        expect(registro.uuid).toBe('uuid-1');
        expect(registro.empresa_id).toBe(7);
        expect(registro.sync).toBe(false);
    });

    test('buildRespuesta y buildTarea asignan uuid', () => {
        const respuesta = buildRespuesta('uuid-1', {pregunta_id: 1, respuesta: 2});
        const tarea = buildTarea('uuid-1', {pregunta_id: 1, tarea: 'T'});
        expect(respuesta.uuid).toBeTruthy();
        expect(respuesta.auditoria_uuid).toBe('uuid-1');
        expect(respuesta.enviado).toBe(false);
        expect(tarea.uuid).toBeTruthy();
        expect(tarea.auditoria_uuid).toBe('uuid-1');
    });
});

describe('persistencia', () => {
    test('guarda y recupera un registro con sus hijos', async () => {
        const data = nuevaAuditoria();
        await saveRegistro(buildRegistro(data));
        await saveRespuesta(buildRespuesta(data.uuid, data.respuestas[0]));
        await saveTarea(buildTarea(data.uuid, data.tareas[0]));

        const registro = await getRegistro(data.uuid);
        expect(registro).not.toBeNull();
        expect(registro.payload.realizador).toBe('Juan Pérez');
        expect(registro.empresa_id).toBe(7);

        const respuestas = await getRespuestas(data.uuid);
        expect(respuestas).toHaveLength(1);
        expect(respuestas[0].pregunta_id).toBe(1);
        expect(respuestas[0].enviado).toBe(false);

        const tareas = await getTareas(data.uuid);
        expect(tareas).toHaveLength(1);
        expect(tareas[0].tarea).toBe('Corregir');
    });

    test('getRegistros filtra por empresa_id', async () => {
        await saveRegistro(buildRegistro(nuevaAuditoria({uuid: 'a', empresa_id: 1})));
        await saveRegistro(buildRegistro(nuevaAuditoria({uuid: 'b', empresa_id: 2})));

        expect(await getRegistros(1)).toHaveLength(1);
        expect(await getRegistros(2)).toHaveLength(1);
        expect(await getRegistros(3)).toHaveLength(0);
        expect(await getAllRegistros()).toHaveLength(2);
    });

    test('setSyncRegistro actualiza sólo el registro indicado', async () => {
        await saveRegistro(buildRegistro(nuevaAuditoria({uuid: 'a'})));
        await saveRegistro(buildRegistro(nuevaAuditoria({uuid: 'b'})));

        await setSyncRegistro('a', true, 42);

        const a = await getRegistro('a');
        const b = await getRegistro('b');
        expect(a.sync).toBe(true);
        expect(a.server_id).toBe(42);
        expect(a.payload.sync).toBe(true);
        expect(b.sync).toBe(false);
        expect(b.server_id).toBeNull();
    });

    test('markRespuestaEnviada marca sólo esa respuesta', async () => {
        await saveRegistro(buildRegistro(nuevaAuditoria()));
        await saveRespuesta(buildRespuesta('uuid-1', {pregunta_id: 1, respuesta: 1}));
        await saveRespuesta(buildRespuesta('uuid-1', {pregunta_id: 2, respuesta: 2}));

        const [primera] = await getRespuestas('uuid-1');
        await markRespuestaEnviada(primera.uuid);

        const respuestas = await getRespuestas('uuid-1');
        const enviadas = respuestas.filter((x) => x.enviado);
        expect(enviadas).toHaveLength(1);
    });

    test('deleteRegistro borra en cascada respuestas, tareas e imágenes', async () => {
        const data = nuevaAuditoria();
        await saveRegistro(buildRegistro(data));
        await saveRespuesta(buildRespuesta(data.uuid, data.respuestas[0]));
        await saveTarea(buildTarea(data.uuid, data.tareas[0]));
        await saveImagenes([buildImagen(data.uuid, {blob: new Blob(['x']), name: 'a.png'})]);

        await deleteRegistro(data.uuid);

        expect(await getRegistro(data.uuid)).toBeNull();
        expect(await getRespuestas(data.uuid)).toHaveLength(0);
        expect(await getTareas(data.uuid)).toHaveLength(0);
        expect(await getImagenes(data.uuid)).toHaveLength(0);
    });

    test('deleteImagenes borra las imágenes de un registro', async () => {
        const data = nuevaAuditoria();
        await saveRegistro(buildRegistro(data));
        await saveImagenes([
            buildImagen(data.uuid, {blob: new Blob(['x']), name: 'a.png'}),
            buildImagen(data.uuid, {blob: new Blob(['y']), name: 'b.png'}),
        ]);

        expect(await deleteImagenes(data.uuid)).toBe(2);
        expect(await getImagenes(data.uuid)).toHaveLength(0);
        // El registro y sus hijos siguen intactos.
        expect(await getRegistro(data.uuid)).not.toBeNull();
    });
});

describe('migración desde localStorage', () => {
    test('migra las auditorías y borra el origen', async () => {
        const legacy = [{
            uuid: 'legacy-1',
            empresa_id: 7,
            fecha: '2026-01-01T00:00:00.000Z',
            sync: false,
            server_id: null,
            realizador: 'Legacy',
            respuestas: [{pregunta_id: 1, respuesta: 1, observacion: ''}],
            tareas: [{pregunta_id: 1, tarea: 'T'}],
            imagenes: [],
        }];
        localStorage.setItem('auditoria', JSON.stringify(legacy));

        const result = await migrateLocalStorageToIDB();
        expect(result.migrated).toBe(1);
        expect(localStorage.getItem('auditoria')).toBeNull();

        const registro = await getRegistro('legacy-1');
        expect(registro).not.toBeNull();
        expect(registro.payload.realizador).toBe('Legacy');
        expect(await getRespuestas('legacy-1')).toHaveLength(1);
        expect(await getTareas('legacy-1')).toHaveLength(1);
    });

    test('es idempotente: la segunda ejecución no vuelve a migrar', async () => {
        localStorage.setItem('auditoria', JSON.stringify([{
            uuid: 'legacy-2',
            empresa_id: 7,
            respuestas: [],
            tareas: [],
            imagenes: [],
        }]));

        await migrateLocalStorageToIDB();
        const second = await migrateLocalStorageToIDB();

        expect(second.skipped).toBe(true);
        expect(await getAllRegistros()).toHaveLength(1);
    });

    test('no borra el origen si no hay datos', async () => {
        const result = await migrateLocalStorageToIDB();
        expect(result.migrated).toBe(0);
        expect(localStorage.getItem('auditoria')).toBeNull();
    });
});
