import {v4 as uuidv4} from 'uuid';
import {
    apiArea,
    apiCargo,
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

export const initializeStorage = () => {
    migrateLegacyAuditorias();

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
    if (!localStorage.getItem('peligro_categoria')) {
        localStorage.setItem('peligro_categoria', JSON.stringify([]));
    }
    if (!localStorage.getItem('peligro')) {
        localStorage.setItem('peligro', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_tipo')) {
        localStorage.setItem('evaluacion_tipo', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_especifica_categoria')) {
        localStorage.setItem('evaluacion_especifica_categoria', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_estado')) {
        localStorage.setItem('evaluacion_estado', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion_pregunta_tipo')) {
        localStorage.setItem('evaluacion_pregunta_tipo', JSON.stringify([]));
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
    if (!localStorage.getItem('lugar')) {
        localStorage.setItem('lugar', JSON.stringify([]));
    }
    if (!localStorage.getItem('cargo')) {
        localStorage.setItem('cargo', JSON.stringify([]));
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
    if (!localStorage.getItem('epp')) {
        localStorage.setItem('epp', JSON.stringify([]));
    }
    if (!localStorage.getItem('evaluacion')) {
        localStorage.setItem('evaluacion', JSON.stringify([]));
    }
    if (!localStorage.getItem('auditoria')) {
        localStorage.setItem('auditoria', JSON.stringify([]));
    }
    if (!localStorage.getItem('cuasiaccidente')) {
        localStorage.setItem('cuasiaccidente', JSON.stringify([]));
    }
    if (!localStorage.getItem('data')) {
        localStorage.setItem('data', JSON.stringify({}));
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

export const fileToBase64 = (file) => {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
        reader.onloadend = () => {
            resolve(reader.result);
        };
        reader.onerror = (error) => {
            reject(error);
        };
        reader.readAsDataURL(file);
    });
}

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

export const updateData = () => {
    const storageConfig = getConfigFromStorage();
    return Promise.all([
        apiData(storageConfig.serverUrl),
        apiSucursal(),
        apiFaena(),
        apiArea(),
        apiSubArea(),
        apiLugar(),
        apiCargo(),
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
                    cargoResponse,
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
                    localStorage.setItem('data', JSON.stringify(data));
                    localStorage.setItem('todo_criticidad', JSON.stringify(data.todo_criticidad));
                    localStorage.setItem('peligro_categoria', JSON.stringify(data.peligro_categoria));
                    localStorage.setItem('peligro', JSON.stringify(data.peligro));
                    localStorage.setItem('evaluacion_tipo', JSON.stringify(data.evaluacion_tipo));
                    localStorage.setItem('evaluacion_especifica_categoria', JSON.stringify(data.evaluacion_especifica_categoria));
                    localStorage.setItem('evaluacion_estado', JSON.stringify(data.evaluacion_estado));
                    localStorage.setItem('evaluacion_pregunta_tipo', JSON.stringify(data.evaluacion_pregunta_tipo));
                });
                if (sucursalResponse.status === 401) {
                    localStorage.setItem('sucursal', JSON.stringify([]));
                    localStorage.setItem('faena', JSON.stringify([]));
                    localStorage.setItem('area', JSON.stringify([]));
                    localStorage.setItem('subarea', JSON.stringify([]));
                    localStorage.setItem('lugar', JSON.stringify([]));
                    localStorage.setItem('cargo', JSON.stringify([]));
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

                    await cargoResponse.json().then((cargoData) => {
                        localStorage.setItem('cargo', JSON.stringify(cargoData));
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
    return trabajadores.find((x) => x.usuario_id === storageConfig.userID) || null;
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

export const getCargoFromStorage = (id) => {
    if (!id) return null;
    const cargos = JSON.parse(localStorage.getItem('cargo')) || [];
    return cargos.find((x) => x.id === parseInt(id)) || null;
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

export const getPeligroFromStorage = (id) => {
    if (!id) return null;
    const peligros = JSON.parse(localStorage.getItem('peligro')) || [];
    return peligros.find((x) => x.id === parseInt(id)) || null;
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

export const getAllAuditoriaFromStorage = (empresa_id) => {
    if (!empresa_id) return null;
    const auditorias = JSON.parse(localStorage.getItem('auditoria') || '[]');
    return auditorias.filter((x) => x.empresa_id === parseInt(empresa_id));
}

export const getAllCuasiAccidenteFromStorage = (empresa_id) => {
    if (!empresa_id) return null;
    const cuasiaccidentes = JSON.parse(localStorage.getItem('cuasiaccidente') || '[]');
    return cuasiaccidentes.filter((x) => x.empresa_id === parseInt(empresa_id));
}

export const getAuditoriaFromStorage = (uuid) => {
    if (!uuid) return null;
    const auditorias = JSON.parse(localStorage.getItem('auditoria')) || [];
    return auditorias.find((x) => x.uuid === uuid) || null;
}

export const generateUUIDForAuditoria = () => {
    const uuid = uuidv4();
    const auditorias = JSON.parse(localStorage.getItem('auditoria')) || [];
    const existingAuditoria = auditorias.find((x) => x.id === uuid);
    if (existingAuditoria) {
        return generateUUIDForAuditoria();
    }
    return uuid;
}

export const generateUUIDForCuasiAccidente = () => {
    const uuid = uuidv4();
    const cuasiaccidentes = JSON.parse(localStorage.getItem('cuasiaccidente')) || [];
    const existingCuasiAccidente = cuasiaccidentes.find((x) => x.id === uuid);
    if (existingCuasiAccidente) {
        return generateUUIDForCuasiAccidente();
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

export const updateSyncAuditoria = (uuid, sync, server_id) => {
    const storageAuditorias = localStorage.getItem('auditoria');
    if (storageAuditorias) {
        const auditorias = JSON.parse(storageAuditorias);
        const index = auditorias.findIndex((x) => x.uuid === uuid);
        if (index !== -1) {
            auditorias[index].sync = sync;
            if (server_id !== undefined) auditorias[index].server_id = server_id;
            localStorage.setItem('auditoria', JSON.stringify(auditorias));
        }
    }
};

export const updateSyncCuasiAccidente = (uuid, sync, server_id) => {
    const storageCuasiAccidentes = localStorage.getItem('cuasiaccidente');
    if (storageCuasiAccidentes) {
        const cuasiaccidentes = JSON.parse(storageCuasiAccidentes);
        const index = cuasiaccidentes.findIndex((x) => x.uuid === uuid);
        if (index !== -1) {
            cuasiaccidentes[index].sync = sync;
            if (server_id !== undefined) cuasiaccidentes[index].server_id = server_id;
            localStorage.setItem('cuasiaccidente', JSON.stringify(cuasiaccidentes));
        }
    }
};

export const getDondeAplica = (obj) => {
    if(obj.faena_id) {
        return `Faena (${obj.faena})`;
    } else if (obj.sucursal_id) {
        return `Sucursal (${obj.sucursal})`;
    } else if (obj.contratista_id) {
        return `Contratista (${obj.contratista})`;
    } else {
        return `Empresa (${obj.empresa})`;
    }
};

export const getCuasiAccidenteFromStorage = (uuid) => {
    if (!uuid) return null;
    const cuasiaccidentes = JSON.parse(localStorage.getItem('cuasiaccidente')) || [];
    return cuasiaccidentes.find((x) => x.uuid === uuid) || null;
}
