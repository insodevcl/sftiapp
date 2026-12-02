import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'react-toastify';
import {Box, Backdrop, CircularProgress, Typography, Avatar} from '@mui/material';
import {
    getConfigFromStorage,
    setConfigToStorage,
    formatDni,
    getShortCompanyName,
    getRealizadorFromConfig,
    updateData
} from '../functions/functions';
import {clearStorageDB} from '../functions/storage';

export function EmpresaPage() {
    const navigate = useNavigate();
    const [isOpenLoading, setOpenLoading] = useState(false);
    const storageConfig = getConfigFromStorage();

    useEffect(() => {
        document.title = 'Seleccionar empresa';
        if (!storageConfig.userToken) return navigate('/config');
    }, []);

    const handleSubmit = async (e) => {
        const empresaID = parseInt(e.currentTarget.getAttribute('data-id'));
        let match = null;
        for (const unidad of (storageConfig?.unidades || [])) {
            for (const empresa of (unidad?.empresas || [])) {
                if (empresa.id === empresaID) {
                    match = empresa;
                    break;
                }
            }
            if (match) break;
        }
        if (!match) return;

        storageConfig.empresaID = match.id;
        storageConfig.empresa = match.nombre;
        storageConfig.empresaDni = formatDni(match.rut);
        storageConfig.empresaLogo = match.logo_url;
        await setConfigToStorage(storageConfig);
        setOpenLoading(true);
        toast.info('Descargando datos de la empresa seleccionada, por favor espere...');
        try {
            const statusUpdateData = await updateData();
            if (!statusUpdateData) {
                toast.error('Error al cargar los datos. Por favor, intente más tarde.');
                return;
            }
            if (!getRealizadorFromConfig()) {
                toast.error(
                    'Su usuario no tiene un trabajador asociado en esta empresa. ' +
                    'Por favor, contacte al administrador.'
                );
                await clearStorageDB();
                localStorage.clear();
                return navigate('/config');
            }
            navigate('/');
        } catch (error) {
            console.error('Error al cargar datos de empresa:', error);
            toast.error('Error al cargar los datos. Por favor, intente más tarde.');
        } finally {
            setOpenLoading(false);
        }
    };

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'start',
                alignItems: 'start',
                minHeight: '100vh',
                p: 2,
                background: 'linear-gradient(135deg, #010b02, #010b02, #59185E, #59185E)',
            }}
        >
            <Typography variant="h5" align="center" color="white" sx={{mb: 2}}>
                Seleccione la empresa con la cual trabajará
            </Typography>
            {storageConfig?.unidades?.map((unidad) => (
                <Box
                    key={unidad.id}
                    sx={{
                        width: '100%',
                        mb: 2,
                    }}
                >
                    <Typography
                        variant="h5"
                        sx={{
                            color: 'white',
                            mb: 1,
                        }}
                    >
                        {unidad.nombre}
                    </Typography>
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(4, 1fr)',
                            gap: 2,
                            py: 1,
                            px: 2,
                            backgroundColor: 'rgba(255, 255, 255, 0.34)',
                            borderRadius: 2,
                        }}
                    >
                        {unidad?.empresas?.map((empresa) => (
                            <Box
                                key={empresa.id}
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'start',
                                    alignItems: 'center',
                                    gap: 1,
                                }}
                            >
                                <Avatar
                                    key={empresa.id}
                                    data-id={empresa.id}
                                    alt={empresa.nombre}
                                    src={empresa.logo_url}
                                    onClick={handleSubmit}
                                    sx={{
                                        width: 64,
                                        height: 64,
                                        backgroundColor: 'white',
                                        color: 'black',
                                        cursor: 'pointer',
                                    }}
                                    imgProps={{
                                        style: {
                                            objectFit: "contain",
                                            width: "95%",
                                        },
                                    }}
                                >
                                    {getShortCompanyName(empresa.nombre)}
                                </Avatar>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        textAlign: 'center',
                                        color: 'white',
                                    }}
                                >
                                    {empresa.nombre}
                                </Typography>
                            </Box>
                        ))}
                    </Box>
                </Box>
            ))}
            <Backdrop
                open={isOpenLoading}
                sx={{
                    color: 'white',
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                }}
            >
                <CircularProgress color="inherit"/>
            </Backdrop>
        </Box>
    );
}
