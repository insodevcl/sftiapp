import {getApiHeaders} from './functions';
const httpProtocol = 'https';
// const httpProtocol = 'http';


export const apiServers = () => {
    return fetch(
        'https://script.google.com/macros/s/AKfycbzxd4L3kJuxoj50zPMOUu242wUHm2ubo5wlF7vQT2CwCtMGfHyQu7jJgOoUuUgEWAwBgw/exec'
    );
};

export const apiToken = (serverUrl, username, password) => {
    return fetch(
        `${httpProtocol}://${serverUrl}/api/user/token/`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password,
            }),
        }
    );
};

export const apiData = (serverUrl) => {
    return fetch(
        `${httpProtocol}://${serverUrl}/api/app/sfti/data/`
    );
}

export const apiUser = (user_id) => {
    const {serverUrl, headers} = getApiHeaders();
    if (!user_id) {
        throw new Error('User ID is required to fetch user data.');
    }
    return fetch(`${httpProtocol}://${serverUrl}/api/user/${user_id}/`, {
        headers: headers,
        method: 'GET',
    });
};

export const apiEmpresa = async () => {
    const {serverUrl, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/empresa/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiSucursal = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/sucursal/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiFaena = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/faena/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiArea = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/area/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiSubArea = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/subarea/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiLugar = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/lugar/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiCargo = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/cargo/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiTrabajador = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/trabajador/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiContratista = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/contratista/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiHerramienta = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/herramienta/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiEquipo = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/equipo/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiMaquinaria = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    // return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/maquinaria/`, {
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/maquina/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiTransporte = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/transporte/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiInstalacion = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/instalacion/`, {
        headers: headers,
        method: 'GET',
    });
}

// export const apiEquipoEmergencia = async () => {
//     const {serverUrl, empresaDni, headers} = getApiHeaders();
//     return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/equipo_emergencia/`, {
//         headers: headers,
//         method: 'GET',
//     });
// }

export const apiEvaluacion = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/evaluacion/`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiAuditoria = async () => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/empresa/${empresaDni}/auditoria/?page_size=20`, {
        headers: headers,
        method: 'GET',
    });
}

export const apiAuditoriaPost = (serverUrl, data) => {
    const {headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/auditoria/`, {
        headers: headers,
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const apiRespuestaPost = (serverUrl, idAuditoria, data) => {
    const {headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/auditoria/${idAuditoria}/respuesta/`, {
        headers: headers,
        method: 'POST',
        body: JSON.stringify(data),
    });
};

export const apiTareaPost = (serverUrl, idAuditoria, data) => {
    const {headers} = getApiHeaders();
    return fetch(`${httpProtocol}://${serverUrl}/api/app/auditoria/${idAuditoria}/tarea`, {
        headers: headers,
        method: 'POST',
        body: JSON.stringify(data),
    });
};

// El archivo se envía como multipart/form-data. No se define Content-Type para
// que el navegador añada el boundary del multipart.
export const apiImagenPost = (serverUrl, idAuditoria, formData) => {
    const {headers} = getApiHeaders();
    const {'Content-Type': contentType, ...multipartHeaders} = headers;
    return fetch(`${httpProtocol}://${serverUrl}/api/app/auditoria/${idAuditoria}/imagen`, {
        headers: multipartHeaders,
        method: 'POST',
        body: formData,
    });
};

// Versión anterior
export const apiLogin = (serverUrl, username, password) => {
    return fetch(`${httpProtocol}://${serverUrl}/api/login/?username=${username}&password=${password}`);
};


// Verifica si la auditoria está en el servidor
export const apiAuditoriaServer = (data) => {
    const {serverUrl, empresaDni, headers} = getApiHeaders();
    const baseURL = `${httpProtocol}://${serverUrl}/api/app/empresa/${empresaDni}/auditoria/check/`;
    const queryString = new URLSearchParams({
        'uuid': data.uuid || null,
        'evaluacion_id': data.evaluacion_id || null,
        'fecha': data.fecha,
    }).toString();
    const url = `${baseURL}?${queryString}`;
    return fetch(url, {
        headers: headers,
        method: 'GET',
    });
};
