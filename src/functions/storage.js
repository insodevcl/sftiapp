import {openDB} from 'idb';
import {v4 as uuidv4} from 'uuid';

const DB_NAME = 'sftiapp';
const DB_VERSION = 1;

const STORE_REGISTROS = 'registros';
const STORE_RESPUESTAS = 'respuestas';
const STORE_TAREAS = 'tareas';
const STORE_IMAGENES = 'imagenes';

const STORES = [STORE_REGISTROS, STORE_RESPUESTAS, STORE_TAREAS, STORE_IMAGENES];

const MIGRATION_FLAG = 'sfti_migrated_v2';

let dbPromise = null;

export const getDB = () => {
    if (!dbPromise) {
        dbPromise = openDB(DB_NAME, DB_VERSION, {
            upgrade(db) {
                if (!db.objectStoreNames.contains(STORE_REGISTROS)) {
                    const store = db.createObjectStore(STORE_REGISTROS, {keyPath: 'uuid'});
                    store.createIndex('empresa_id', 'empresa_id');
                }
                if (!db.objectStoreNames.contains(STORE_RESPUESTAS)) {
                    const store = db.createObjectStore(STORE_RESPUESTAS, {keyPath: 'uuid'});
                    store.createIndex('auditoria_uuid', 'auditoria_uuid');
                }
                if (!db.objectStoreNames.contains(STORE_TAREAS)) {
                    const store = db.createObjectStore(STORE_TAREAS, {keyPath: 'uuid'});
                    store.createIndex('auditoria_uuid', 'auditoria_uuid');
                }
                if (!db.objectStoreNames.contains(STORE_IMAGENES)) {
                    const store = db.createObjectStore(STORE_IMAGENES, {keyPath: 'uuid'});
                    store.createIndex('auditoria_uuid', 'auditoria_uuid');
                }
            }
        });
    }
    return dbPromise;
};

// ---------------------------------------------------------------------------
// Construcción de registros
// ---------------------------------------------------------------------------

export const buildRegistro = (data) => {
    const {respuestas, tareas, imagenes, ...payload} = data;
    return {
        uuid: data.uuid || uuidv4(),
        empresa_id: parseInt(data.empresa_id) || 0,
        sync: data.sync === true,
        server_id: data.server_id ?? null,
        fecha: data.fecha || null,
        respuestas_enviadas: false,
        tareas_enviadas: false,
        imagenes_enviadas: false,
        payload: {
            ...payload,
            uuid: data.uuid || payload.uuid,
            sync: data.sync === true,
            server_id: data.server_id ?? null,
        },
    };
};

export const buildRespuesta = (auditoria_uuid, respuesta) => ({
    uuid: respuesta.uuid || uuidv4(),
    auditoria_uuid,
    pregunta_id: respuesta.pregunta_id,
    respuesta: respuesta.respuesta,
    observacion: respuesta.observacion || '',
    enviado: false,
});

export const buildTarea = (auditoria_uuid, tarea) => ({
    uuid: tarea.uuid || uuidv4(),
    auditoria_uuid,
    pregunta_id: tarea.pregunta_id,
    tarea: tarea.tarea,
    descripcion: tarea.descripcion,
    supervisor_id: tarea.supervisor_id,
    responsable_id: tarea.responsable_id,
    criticidad_id: tarea.criticidad_id,
    fecha_cierre: tarea.fecha_cierre,
    enviado: false,
});

export const buildImagen = (auditoria_uuid, imagen) => ({
    uuid: imagen.uuid || uuidv4(),
    auditoria_uuid,
    blob: imagen.blob,
    name: imagen.name || '',
    type: imagen.type || '',
    size: imagen.size || 0,
    enviado: false,
});

// ---------------------------------------------------------------------------
// Registros
// ---------------------------------------------------------------------------

export const getRegistros = async (empresa_id) => {
    const db = await getDB();
    return db.getAllFromIndex(STORE_REGISTROS, 'empresa_id', parseInt(empresa_id) || 0);
};

export const getAllRegistros = async () => {
    const db = await getDB();
    return db.getAll(STORE_REGISTROS);
};

export const getRegistro = async (uuid) => {
    if (!uuid) return null;
    const db = await getDB();
    return (await db.get(STORE_REGISTROS, uuid)) || null;
};

export const saveRegistro = async (registro) => {
    const db = await getDB();
    await db.put(STORE_REGISTROS, registro);
    return registro;
};

export const setSyncRegistro = async (uuid, sync, server_id) => {
    if (!uuid) return null;
    const db = await getDB();
    const tx = db.transaction(STORE_REGISTROS, 'readwrite');
    const registro = await tx.store.get(uuid);
    if (!registro) {
        await tx.done;
        return null;
    }
    registro.sync = sync;
    if (server_id !== undefined) registro.server_id = server_id;
    registro.payload = {...registro.payload, sync, server_id: registro.server_id};
    await tx.store.put(registro);
    await tx.done;
    return registro;
};

export const deleteRegistro = async (uuid) => {
    if (!uuid) return false;
    const db = await getDB();
    const tx = db.transaction(STORES, 'readwrite');
    await tx.objectStore(STORE_REGISTROS).delete(uuid);
    await deleteHijos(tx, uuid);
    await tx.done;
    return true;
};

export const clearStorageDB = async () => {
    const db = await getDB();
    const tx = db.transaction(STORES, 'readwrite');
    for (const storeName of STORES) {
        await tx.objectStore(storeName).clear();
    }
    await tx.done;
};

export const estimarUso = async () => {
    if (!navigator.storage || !navigator.storage.estimate) return null;
    return navigator.storage.estimate();
};

// ---------------------------------------------------------------------------
// Respuestas / tareas / imágenes
// ---------------------------------------------------------------------------

export const getRespuestas = async (auditoria_uuid) => {
    if (!auditoria_uuid) return [];
    const db = await getDB();
    return db.getAllFromIndex(STORE_RESPUESTAS, 'auditoria_uuid', auditoria_uuid);
};

export const saveRespuesta = async (respuesta) => {
    const db = await getDB();
    await db.put(STORE_RESPUESTAS, respuesta);
    return respuesta;
};

export const markRespuestaEnviada = async (uuid) => {
    return markEnviado(STORE_RESPUESTAS, uuid);
};

export const getTareas = async (auditoria_uuid) => {
    if (!auditoria_uuid) return [];
    const db = await getDB();
    return db.getAllFromIndex(STORE_TAREAS, 'auditoria_uuid', auditoria_uuid);
};

export const saveTarea = async (tarea) => {
    const db = await getDB();
    await db.put(STORE_TAREAS, tarea);
    return tarea;
};

export const markTareaEnviada = async (uuid) => {
    return markEnviado(STORE_TAREAS, uuid);
};

export const getImagenes = async (auditoria_uuid) => {
    if (!auditoria_uuid) return [];
    const db = await getDB();
    return db.getAllFromIndex(STORE_IMAGENES, 'auditoria_uuid', auditoria_uuid);
};

export const saveImagenes = async (imagenes) => {
    if (!imagenes || imagenes.length === 0) return [];
    const db = await getDB();
    const tx = db.transaction(STORE_IMAGENES, 'readwrite');
    for (const imagen of imagenes) {
        await tx.store.put(imagen);
    }
    await tx.done;
    return imagenes;
};

export const markImagenEnviada = async (uuid) => {
    return markEnviado(STORE_IMAGENES, uuid);
};

export const deleteImagenes = async (auditoria_uuid) => {
    if (!auditoria_uuid) return 0;
    const db = await getDB();
    const tx = db.transaction(STORE_IMAGENES, 'readwrite');
    const count = await deletePorIndice(tx, STORE_IMAGENES, auditoria_uuid);
    await tx.done;
    return count;
};

// ---------------------------------------------------------------------------
// Ensamblado
// ---------------------------------------------------------------------------

const groupByAuditoria = (items) => {
    const grouped = {};
    for (const item of items) {
        const key = item.auditoria_uuid;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(item);
    }
    return grouped;
};

/**
 * Reensambla los registros con sus respuestas.
 * No incluye imágenes: son Blobs pesados y no hacen falta para listar.
 */
export const assembleRegistros = async (registros) => {
    if (!registros || registros.length === 0) return [];
    const db = await getDB();
    const respuestas = await db.getAll(STORE_RESPUESTAS);
    const grouped = groupByAuditoria(respuestas);
    return registros.map((registro) => ({
        ...registro.payload,
        uuid: registro.uuid,
        sync: registro.sync,
        server_id: registro.server_id,
        respuestas: grouped[registro.uuid] || [],
    }));
};

/**
 * Reensambla un registro con respuestas, tareas e imágenes.
 */
export const assembleRegistro = async (registro) => {
    if (!registro) return null;
    const [respuestas, tareas, imagenes] = await Promise.all([
        getRespuestas(registro.uuid),
        getTareas(registro.uuid),
        getImagenes(registro.uuid),
    ]);
    return {
        ...registro.payload,
        uuid: registro.uuid,
        sync: registro.sync,
        server_id: registro.server_id,
        respuestas,
        tareas,
        imagenes,
    };
};

/**
 * Crea object URLs para poder mostrar las imágenes.
 * El llamador es responsable de revocarlos (URL.revokeObjectURL) al desmontar.
 */
export const createImageUrls = (imagenes) =>
    (imagenes || []).map((imagen) => ({
        ...imagen,
        url: imagen.blob ? URL.createObjectURL(imagen.blob) : null,
    }));

// ---------------------------------------------------------------------------
// Migración desde localStorage
// ---------------------------------------------------------------------------

const dataUriToBlob = async (dataUri) => {
    const response = await fetch(dataUri);
    return response.blob();
};

const imagenToBlob = async (imagen) => {
    if (!imagen) return null;
    if (imagen.blob instanceof Blob) return imagen.blob;
    if (imagen.base64) {
        try {
            return await dataUriToBlob(imagen.base64);
        } catch (err) {
            console.warn('No se pudo convertir la imagen a Blob:', err);
            return null;
        }
    }
    if (typeof imagen.url === 'string' && imagen.url.startsWith('data:')) {
        try {
            return await dataUriToBlob(imagen.url);
        } catch (err) {
            console.warn('No se pudo convertir la imagen a Blob:', err);
            return null;
        }
    }
    return null;
};

const migrarAuditoria = async (db, auditoria) => {
    const uuid = auditoria.uuid || uuidv4();
    const {respuestas = [], tareas = [], imagenes = [], ...resto} = auditoria;

    // La conversión a Blob se hace ANTES de abrir la transacción: hacer await
    // de un fetch dentro de una transacción de IndexedDB la deja inactiva.
    const imagenesPreparadas = [];
    for (const imagen of imagenes) {
        const blob = await imagenToBlob(imagen);
        if (!blob) continue;
        imagenesPreparadas.push({
            uuid: imagen.uuid || uuidv4(),
            auditoria_uuid: uuid,
            blob,
            name: imagen.name || '',
            type: imagen.type || blob.type || '',
            size: imagen.size || blob.size || 0,
            enviado: false,
        });
    }

    const tx = db.transaction(STORES, 'readwrite');

    await tx.objectStore(STORE_REGISTROS).put({
        uuid,
        empresa_id: parseInt(auditoria.empresa_id) || 0,
        sync: auditoria.sync === true,
        server_id: auditoria.server_id ?? null,
        fecha: auditoria.fecha || null,
        respuestas_enviadas: false,
        tareas_enviadas: false,
        imagenes_enviadas: false,
        payload: {
            ...resto,
            uuid,
            sync: auditoria.sync === true,
            server_id: auditoria.server_id ?? null,
        },
    });

    for (const respuesta of respuestas) {
        if (!respuesta) continue;
        await tx.objectStore(STORE_RESPUESTAS).put(buildRespuesta(uuid, respuesta));
    }

    for (const tarea of tareas) {
        if (!tarea) continue;
        await tx.objectStore(STORE_TAREAS).put(buildTarea(uuid, tarea));
    }

    for (const imagen of imagenesPreparadas) {
        await tx.objectStore(STORE_IMAGENES).put(imagen);
    }

    await tx.done;
};

export const migrateLocalStorageToIDB = async () => {
    if (localStorage.getItem(MIGRATION_FLAG)) {
        return {migrated: 0, skipped: true};
    }

    const raw = localStorage.getItem('auditoria');
    if (!raw) {
        localStorage.setItem(MIGRATION_FLAG, '1');
        return {migrated: 0, skipped: false};
    }

    let auditorias;
    try {
        auditorias = JSON.parse(raw);
    } catch (err) {
        console.warn('No se pudo parsear "auditoria" durante la migración:', err);
        return {migrated: 0, skipped: false, error: err};
    }

    if (!Array.isArray(auditorias)) {
        localStorage.setItem(MIGRATION_FLAG, '1');
        return {migrated: 0, skipped: false};
    }

    const db = await getDB();
    let migrated = 0;
    for (const auditoria of auditorias) {
        if (!auditoria || typeof auditoria !== 'object') continue;
        try {
            await migrarAuditoria(db, auditoria);
            migrated++;
        } catch (err) {
            // No se borra el origen: se reintenta en el próximo arranque.
            console.error(`Error migrando la auditoría ${auditoria.uuid}:`, err);
            return {migrated, skipped: false, error: err};
        }
    }

    localStorage.removeItem('auditoria');
    localStorage.setItem(MIGRATION_FLAG, '1');
    console.info(`Migradas ${migrated} auditorías a IndexedDB`);
    return {migrated, skipped: false};
};

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

const markEnviado = async (storeName, uuid) => {
    if (!uuid) return null;
    const db = await getDB();
    const tx = db.transaction(storeName, 'readwrite');
    const item = await tx.store.get(uuid);
    if (!item) {
        await tx.done;
        return null;
    }
    item.enviado = true;
    await tx.store.put(item);
    await tx.done;
    return item;
};

const deletePorIndice = async (tx, storeName, auditoria_uuid) => {
    const index = tx.objectStore(storeName).index('auditoria_uuid');
    let cursor = await index.openCursor(auditoria_uuid);
    let count = 0;
    while (cursor) {
        cursor.delete();
        count++;
        cursor = await cursor.continue();
    }
    return count;
};

const deleteHijos = async (tx, auditoria_uuid) => {
    await deletePorIndice(tx, STORE_RESPUESTAS, auditoria_uuid);
    await deletePorIndice(tx, STORE_TAREAS, auditoria_uuid);
    await deletePorIndice(tx, STORE_IMAGENES, auditoria_uuid);
};
