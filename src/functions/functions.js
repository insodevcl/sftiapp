import {v4 as uuidv4} from 'uuid';
import {
    apiArea,
    apiContratista,
    apiData,
    apiEquipo,
    apiEvaluacion,
    apiFaena,
    apiHerramienta,
    apiInstalacion,
    apiLugar,
    apiMaquinaria,
    apiSubArea,
    apiSucursal,
    apiTrabajador,
    apiTransporte
} from './api.js';
import {
    assembleRegistros,
    assembleRegistro,
    getAllRegistros,
    getRegistros,
    getRegistro,
    migrateLocalStorageToIDB,
    setSyncRegistro
} from './storage.js';

export const migrateLegacyAuditorias = () => {
    const legacyRaw = localStorage.getItem('auditorias');
    if (!legacyRaw) return;

    let legacy;
    try {
        legacy = JSON.parse(legacyRaw);
    } catch (err) {
        console.warn('No se pudo parsear legacy "auditorias":', err);
        return;
    }
    if (!Array.isArray(legacy) || legacy.length === 0) {
        localStorage.setItem('auditorias', JSON.stringify([]));
        return;
    }

    let current;
    try {
        current = JSON.parse(localStorage.getItem('auditoria') || '[]');
        if (!Array.isArray(current)) current = [];
    } catch (err) {
        current = [];
    }

    const existingUuids = new Set(
        current.filter((a) => a && a.uuid).map((a) => a.uuid)
    );

    let migratedCount = 0;
    for (const item of legacy) {
        if (!item || typeof item !== 'object') continue;
        if (Object.prototype.hasOwnProperty.call(item, 'auditoria_id')
            && !Object.prototype.hasOwnProperty.call(item, 'evaluacion_id')) {
            item.evaluacion_id = item.auditoria_id;
            delete item.auditoria_id;
        }
        if (!item.uuid) {
            item.uuid = uuidv4();
        }
        if (existingUuids.has(item.uuid)) continue;
        if (item.sync === undefined) item.sync = false;
        if (item.server_id === undefined) item.server_id = null;
        current.push(item);
        existingUuids.add(item.uuid);
        migratedCount++;
    }

    if (migratedCount > 0) {
        localStorage.setItem('auditoria', JSON.stringify(current));
        console.info(`Migradas ${migratedCount} auditorias legacy a clave 'auditoria'`);
    }

    localStorage.setItem('auditorias', JSON.stringify([]));
};

export const initializeStorage = async () => {
    migrateLegacyAuditorias();

    // Las auditorías se guardan en IndexedDB. La migración es idempotente: si
    // falla, el origen permanece en localStorage y se reintenta en el próximo
    // arranque.
    try {
        await migrateLocalStorageToIDB();
    } catch (error) {
        console.error('Error al migrar las auditorías a IndexedDB:', error);
    }

    if (!localStorage.getItem('config')) {
        localStorage.setItem(
            'config',
            JSON.stringify({
                serverUrl: null,
                userID: null,
                userName: null,
                userFullName: null,
                userEmail: null,
                userToken: null,
                loginStatus: false,
                unidades: null,
                empresa: null,
                empresaID: null,
                empresaDni: null,
                empresaLogo: null,
                // Versión anterior
                user: null,
                server: null,
            })
        );
    }
    if (!localStorage.getItem('todo_criticidad')) {
        localStorage.setItem('todo_criticidad', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_tipo')) {
        localStorage.setItem('evaluacion_tipo', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_especifica_categoria')) {
        localStorage.setItem('evaluacion_especifica_categoria', JSON.stringify([]));
    }
    if (!localStorage.getItem('trabajador')) {
        localStorage.setItem('trabajador', JSON.stringify([]));
    }
    if (!localStorage.getItem('sucursal')) {
        localStorage.setItem('sucursal', JSON.stringify([]));
    }
    if (!localStorage.getItem('faena')) {
        localStorage.setItem('faena', JSON.stringify([]));
    }
    if (!localStorage.getItem('contratista')) {
        localStorage.setItem('contratista', JSON.stringify([]));
    }
    if (!localStorage.getItem('area')) {
        localStorage.setItem('area', JSON.stringify([]));
    }
    if (!localStorage.getItem('subarea')) {
        localStorage.setItem('subarea', JSON.stringify([]));
    }
    if (!localStorage.getItem('lugar')) {
        localStorage.setItem('lugar', JSON.stringify([]));
    }
    if (!localStorage.getItem('herramienta')) {
        localStorage.setItem('herramienta', JSON.stringify([]));
    }
    if (!localStorage.getItem('equipo')) {
        localStorage.setItem('equipo', JSON.stringify([]));
    }
    if (!localStorage.getItem('maquinaria')) {
        localStorage.setItem('maquinaria', JSON.stringify([]));
    }
    if (!localStorage.getItem('transporte')) {
        localStorage.setItem('transporte', JSON.stringify([]));
    }
    if (!localStorage.getItem('instalacion')) {
        localStorage.setItem('instalacion', JSON.stringify([]));
    }
    if (!localStorage.getItem('equipo_emergencia')) {
        localStorage.setItem('equipo_emergencia', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion')) {
        localStorage.setItem('evaluacion', JSON.stringify([]));
    }
    // Módulo de cuasi-accidentes eliminado: se limpia la data huérfana.
    localStorage.removeItem('cuasiaccidente');
    // Catálogos que la app ya no utiliza: se limpian para liberar cuota.
    for (const key of [
        'data',
        'epp',
        'peligro_categoria',
        'peligro',
        'evaluacion_estado',
        'evaluacion_pregunta_tipo',
        'cargo'
    ]) {
        localStorage.removeItem(key);
    }
};

export const getConfigFromStorage = () => {
    const storageConfig = localStorage.getItem('config');
    if (storageConfig) {
        return JSON.parse(storageConfig);
    } else {
        const config = {
            serverUrl: null,
            userID: null,
            userName: null,
            userFullName: null,
            userEmail: null,
            userToken: null,
            loginStatus: false,
            unidades: null,
            empresa: null,
            empresaID: null,
            empresaDni: null,
            empresaLogo: null,
            // Versión anterior
            user: null,
            server: null,
        };
        localStorage.setItem('config', JSON.stringify(config));
        return config;
    }
};

export const setConfigToStorage = (config) => {
    config = {
        ...getConfigFromStorage(),
        ...config,
    };
    localStorage.setItem('config', JSON.stringify(config));
};

export const getApiHeaders = () => {
    const storageConfig = getConfigFromStorage();
    if (!storageConfig.serverUrl || !storageConfig.userToken) {
        throw new Error('Server URL or user token is not set in storage config.');
    }
    return {
        serverUrl: storageConfig.serverUrl,
        empresaDni: storageConfig.empresaDni,
        headers: {
            'Content-Type': 'application/json',
            Authorization: storageConfig.userToken,
        },
    };
};

export const stringToLocalDateTime = (string) => {
    const date = new Date(string);
    return date.toLocaleString().replace(',', '');
};

export const formatDni = (dni) => {
    if (!dni) return '';
    dni = dni.toUpperCase();
    dni = dni.replace(/[^0-9, K]+/g, '');
    return dni;
};

export const getShortCompanyName = (name) => {
    if (!name) return '';
    const words = name.toUpperCase().split(' ');
    if (words.length > 1) {
        return `${words[0].substring(0, 1)} ${words[1].substring(0, 1)}`;
    }
    return `${words[0].substring(0, 1)} ${words[0].substring(1, 2)}`;
};

export const getAppVersion = () => process.env.REACT_APP_VERSION || '';

export const updateData = () => {
    const storageConfig = getConfigFromStorage();
    return Promise.all([
        apiData(storageConfig.serverUrl),
        apiSucursal(),
        apiFaena(),
        apiArea(),
        apiSubArea(),
        apiLugar(),
        apiTrabajador(),
        apiContratista(),
        apiEvaluacion(),
        apiHerramienta(),
        apiEquipo(),
        apiMaquinaria(),
        apiTransporte(),
        apiInstalacion()
    ])
        .then(async (
                [
                    dataResponse,
                    sucursalResponse,
                    faenaResponse,
                    areaResponse,
                    subAreaResponse,
                    lugarResponse,
                    trabajadorResponse,
                    contratistaResponse,
                    evaluacionResponse,
                    herramientaResponse,
                    equipoResponse,
                    maquinariaResponse,
                    transporteResponse,
                    instalacionResponse
                ]
            ) => {
                await dataResponse.json().then((data) => {
                    localStorage.setItem('todo_criticidad', JSON.stringify(data.todo_criticidad));
                    localStorage.setItem('evaluacion_tipo', JSON.stringify(data.evaluacion_tipo));
                    localStorage.setItem('evaluacion_especifica_categoria', JSON.stringify(data.evaluacion_especifica_categoria));
                });
                if (sucursalResponse.status === 401) {
                    localStorage.setItem('sucursal', JSON.stringify([]));
                    localStorage.setItem('faena', JSON.stringify([]));
                    localStorage.setItem('area', JSON.stringify([]));
                    localStorage.setItem('subarea', JSON.stringify([]));
                    localStorage.setItem('lugar', JSON.stringify([]));
                    localStorage.setItem('trabajador', JSON.stringify([]));
                    localStorage.setItem('contratista', JSON.stringify([]));
                    localStorage.setItem('herramienta', JSON.stringify([]));
                    localStorage.setItem('equipo', JSON.stringify([]));
                    localStorage.setItem('maquinaria', JSON.stringify([]));
                    localStorage.setItem('transporte', JSON.stringify([]));
                    localStorage.setItem('instalacion', JSON.stringify([]));
                    localStorage.setItem('evaluacion', JSON.stringify([]));
                    throw new Error('Unauthorized: Invalid token or session expired.');
                } else {

                    await sucursalResponse.json().then((sucursalData) => {
                        localStorage.setItem('sucursal', JSON.stringify(sucursalData));
                    });

                    await faenaResponse.json().then((faenaData) => {
                        localStorage.setItem('faena', JSON.stringify(faenaData));
                    });

                    await areaResponse.json().then((areaData) => {
                        localStorage.setItem('area', JSON.stringify(areaData));
                    });

                    await subAreaResponse.json().then((subAreaData) => {
                        localStorage.setItem('subarea', JSON.stringify(subAreaData));
                    });

                    await lugarResponse.json().then((lugarData) => {
                        localStorage.setItem('lugar', JSON.stringify(lugarData));
                    });

                    await trabajadorResponse.json().then((trabajadorData) => {
                        localStorage.setItem('trabajador', JSON.stringify(trabajadorData));
                    });

                    await contratistaResponse.json().then((contratistaData) => {
                        localStorage.setItem('contratista', JSON.stringify(contratistaData));
                    });

                    await herramientaResponse.json().then((herramientaData) => {
                        localStorage.setItem('herramienta', JSON.stringify(herramientaData));
                    });

                    await equipoResponse.json().then((equipoData) => {
                        localStorage.setItem('equipo', JSON.stringify(equipoData));
                    });

                    await maquinariaResponse.json().then((maquinariaData) => {
                        localStorage.setItem('maquinaria', JSON.stringify(maquinariaData));
                    });

                    await transporteResponse.json().then((transporteData) => {
                        localStorage.setItem('transporte', JSON.stringify(transporteData));
                    });

                    await instalacionResponse.json().then((instalacionData) => {
                        localStorage.setItem('instalacion', JSON.stringify(instalacionData));
                    });

                    await evaluacionResponse.json().then((evaluacionData) => {
                        localStorage.setItem('evaluacion', JSON.stringify(evaluacionData));
                    });
                    return true;
                }
            }
        )
        .catch((error) => {
            console.error('Error loading data:', error);
            return false;
        });
}

export const getRealizadorFromConfig = () => {
    const storageConfig = getConfigFromStorage();
    const trabajadores = JSON.parse(localStorage.getItem('trabajador')) || [];
    if (!storageConfig.userID) return null;
    return trabajadores.find((x) => Number(x.usuario_id) === Number(storageConfig.userID)) || null;
}

export const getCriticidadFromStorage = (id) => {
    if (!id) return null;
    const criticidades = JSON.parse(localStorage.getItem('todo_criticidad')) || [];
    return criticidades.find((x) => x.id === parseInt(id)) || null;
}

export const getSucursalFromStorage = (id) => {
    if (!id) return null;
    const sucursales = JSON.parse(localStorage.getItem('sucursal')) || [];
    return sucursales.find((x) => x.id === parseInt(id)) || null;
}

export const getFaenaFromStorage = (id) => {
    if (!id) return null;
    const faenas = JSON.parse(localStorage.getItem('faena')) || [];
    return faenas.find((x) => x.id === parseInt(id)) || null;
}

export const getSubAreaFromStorage = (id) => {
    if (!id) return null;
    const areas = JSON.parse(localStorage.getItem('area')) || [];
    for (const area of areas) {
        const subArea = area.subareas.find((x) => x.id === parseInt(id));
        if (subArea) return subArea;
    }
    return null;
}

export const getLugarFromStorage = (id) => {
    if (!id) return null;
    const lugares = JSON.parse(localStorage.getItem('lugar')) || [];
    return lugares.find((x) => x.id === parseInt(id)) || null;
}

export const getTrabajadorFromStorage = (id) => {
    if (!id) return null;
    const trabajadores = JSON.parse(localStorage.getItem('trabajador')) || [];
    return trabajadores.find((x) => x.id === parseInt(id)) || null;
}

export const getContratistaFromStorage = (id) => {
    if (!id) return null;
    const contratistas = JSON.parse(localStorage.getItem('contratista')) || [];
    return contratistas.find((x) => x.id === parseInt(id)) || null;
}

export const getHerramientaFromStorage = (id) => {
    if (!id) return null;
    const herramientas = JSON.parse(localStorage.getItem('herramienta')) || [];
    return herramientas.find((x) => x.id === parseInt(id)) || null;
}

export const getEquipoFromStorage = (id) => {
    if (!id) return null;
    const equipos = JSON.parse(localStorage.getItem('equipo')) || [];
    return equipos.find((x) => x.id === parseInt(id)) || null;
}

export const getMaquinariaFromStorage = (id) => {
    if (!id) return null;
    const maquinarias = JSON.parse(localStorage.getItem('maquinaria')) || [];
    return maquinarias.find((x) => x.id === parseInt(id)) || null;
}

export const getTransporteFromStorage = (id) => {
    if (!id) return null;
    const transportes = JSON.parse(localStorage.getItem('transporte')) || [];
    return transportes.find((x) => x.id === parseInt(id)) || null;
}

export const getInstalacionFromStorage = (id) => {
    if (!id) return null;
    const instalaciones = JSON.parse(localStorage.getItem('instalacion')) || [];
    return instalaciones.find((x) => x.id === parseInt(id)) || null;
}

export const getEquipoEmergenciaFromStorage = (id) => {
    if (!id) return null;
    const equiposEmergencia = JSON.parse(localStorage.getItem('equipo_emergencia')) || [];
    return equiposEmergencia.find((x) => x.id === parseInt(id)) || null;
}

export const getEvaluacionFromStorage = (id) => {
    if (!id) return null;
    const evaluaciones = JSON.parse(localStorage.getItem('evaluacion')) || [];
    return evaluaciones.find((x) => x.id === parseInt(id)) || null;
}

export const getAllAuditoriaFromStorage = async (empresa_id) => {
    if (!empresa_id) return [];
    const registros = await getRegistros(empresa_id);
    return assembleRegistros(registros);
}

export const getAuditoriaFromStorage = async (uuid) => {
    if (!uuid) return null;
    const registro = await getRegistro(uuid);
    return assembleRegistro(registro);
}

export const generateUUIDForAuditoria = async () => {
    const uuid = uuidv4();
    const registros = await getAllRegistros();
    const existingAuditoria = registros.find((x) => x.uuid === uuid);
    if (existingAuditoria) {
        return generateUUIDForAuditoria();
    }
    return uuid;
}

export const getPreguntaForEvaluacionFromStorage = (evaluacion_id, pregunta_id) => {
    if (!evaluacion_id || !pregunta_id) return null;
    const evaluaciones = JSON.parse(localStorage.getItem('evaluacion')) || [];
    const evaluacion = evaluaciones.find((x) => x.id === evaluacion_id);
    if (evaluacion) {
        for (const grupo of evaluacion.grupos) {
            const pregunta = grupo.preguntas.find((x) => x.id === pregunta_id);
            if (pregunta) return pregunta;
        }
    }
    return null;
}

export const updateSyncAuditoria = async (uuid, sync, server_id) => {
    return setSyncRegistro(uuid, sync, server_id);
};
