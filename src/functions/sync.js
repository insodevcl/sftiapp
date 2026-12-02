import {apiAuditoriaPost, apiImagenPost, apiRespuestaPost, apiTareaPost} from './api.js';
import {getConfigFromStorage} from './functions.js';
import {PRUNE_IMAGES_AFTER_SYNC} from './constants.js';
import {
    deleteImagenes,
    getImagenes,
    getRegistro,
    getRespuestas,
    getTareas,
    markImagenEnviada,
    markRespuestaEnviada,
    markTareaEnviada,
    setSyncRegistro,
} from './storage.js';

const esRespuestaOk = (response) => response.status === 200 || response.status === 201;

/**
 * Sincroniza una auditoría con el servidor.
 *
 * El envío es secuencial porque cada endpoint depende del id devuelto por el
 * POST de la auditoría: primero la auditoría, luego las respuestas, las tareas
 * y por último las imágenes.
 *
 * Cada item guarda su estado `enviado`, de modo que un reintento sólo vuelve
 * a enviar lo que quedó pendiente.
 */
export const syncAuditoriaCompleta = async (uuid) => {
    const registro = await getRegistro(uuid);
    if (!registro) {
        return {ok: false, server_id: null, errores: ['No se encontró la auditoría']};
    }

    const {serverUrl} = getConfigFromStorage();
    const errores = [];

    // 1. Auditoría. Si ya tiene server_id no se vuelve a enviar.
    let server_id = registro.server_id;
    if (!server_id) {
        try {
            const response = await apiAuditoriaPost(serverUrl, registro.payload);
            if (!esRespuestaOk(response)) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            if (!data?.status) {
                throw new Error(data?.message || 'El servidor no confirmó el registro');
            }
            server_id = data.id;
            await setSyncRegistro(uuid, false, server_id);
        } catch (error) {
            console.error('Error al sincronizar la auditoría:', error);
            return {ok: false, server_id: null, errores: [error.message]};
        }
    }

    const [respuestas, tareas, imagenes] = await Promise.all([
        getRespuestas(uuid),
        getTareas(uuid),
        getImagenes(uuid),
    ]);

    // 2. Respuestas.
    for (const respuesta of respuestas) {
        if (respuesta.enviado) continue;
        try {
            const response = await apiRespuestaPost(serverUrl, server_id, {
                uuid: respuesta.uuid,
                pregunta_id: respuesta.pregunta_id,
                respuesta: respuesta.respuesta,
                observacion: respuesta.observacion,
            });
            if (!esRespuestaOk(response)) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }
            await markRespuestaEnviada(respuesta.uuid);
        } catch (error) {
            console.error(`Error al sincronizar la respuesta ${respuesta.uuid}:`, error);
            errores.push(`Respuesta ${respuesta.pregunta_id}: ${error.message}`);
        }
    }

    // 3. Tareas.
    for (const tarea of tareas) {
        if (tarea.enviado) continue;
        try {
            const response = await apiTareaPost(serverUrl, server_id, {
                uuid: tarea.uuid,
                pregunta_id: tarea.pregunta_id,
                tarea: tarea.tarea,
                descripcion: tarea.descripcion,
                supervisor_id: tarea.supervisor_id,
                responsable_id: tarea.responsable_id,
                criticidad_id: tarea.criticidad_id,
                fecha_cierre: tarea.fecha_cierre,
            });
            if (!esRespuestaOk(response)) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }
            await markTareaEnviada(tarea.uuid);
        } catch (error) {
            console.error(`Error al sincronizar la tarea ${tarea.uuid}:`, error);
            errores.push(`Tarea ${tarea.pregunta_id}: ${error.message}`);
        }
    }

    // 4. Imágenes.
    for (const imagen of imagenes) {
        if (imagen.enviado) continue;
        try {
            const formData = new FormData();
            formData.append('uuid', imagen.uuid);
            formData.append('name', imagen.name);
            formData.append('type', imagen.type);
            formData.append('size', String(imagen.size));
            formData.append('imagen', imagen.blob, imagen.name);
            const response = await apiImagenPost(serverUrl, server_id, formData);
            if (!esRespuestaOk(response)) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }
            await markImagenEnviada(imagen.uuid);
        } catch (error) {
            console.error(`Error al sincronizar la imagen ${imagen.uuid}:`, error);
            errores.push(`Imagen ${imagen.name || imagen.uuid}: ${error.message}`);
        }
    }

    if (errores.length > 0) {
        // Quedan items pendientes: el registro sigue sin sincronizar y un
        // reintento enviará sólo lo que falte.
        return {ok: false, server_id, errores};
    }

    await setSyncRegistro(uuid, true, server_id);

    // La poda de imágenes queda implementada pero desactivada hasta que el
    // backend persista las imágenes (ver PRUNE_IMAGES_AFTER_SYNC).
    if (PRUNE_IMAGES_AFTER_SYNC) {
        await deleteImagenes(uuid);
    }

    return {ok: true, server_id, errores: []};
};
