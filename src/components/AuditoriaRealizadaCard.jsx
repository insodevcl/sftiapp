import {useState, useEffect} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'react-toastify';
import {
    Box,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Card,
    CardContent,
    CardActions,
    Button,
    Stack,
    CircularProgress,
    Typography,
    Divider,
    Paper,
    Alert, CardHeader,
} from '@mui/material';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudSyncIcon from '@mui/icons-material/CloudSync';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import {
    getConfigFromStorage,
    getEvaluacionFromStorage,
    stringToLocalDateTime,
    updateSyncAuditoria
} from '../functions/functions';
import {
    apiAuditoriaPost,
    apiAuditoriaServer,
} from "../functions/api";
import {CircularProgressWithLabel} from './CircularProgressWithLabel';

export function AuditoriaRealizadaCard({auditoriaRealizada, setAuditoriasRealizada}) {
    const storageConfig = getConfigFromStorage();
    const evaluacion = getEvaluacionFromStorage(auditoriaRealizada.evaluacion_id);
    const [isLoading, setIsLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [online, setOnline] = useState(navigator.onLine);
    const [sync, setSync] = useState(auditoriaRealizada.sync);
    const [syncing, setSyncing] = useState(false);
    const [nPreguntas, setNPreguntas] = useState(0);
    const [nRespuestasSi, setNRespuestasSi] = useState(0);
    const [nRespuestasNo, setNRespuestasNo] = useState(0);
    const [nRespuestasNC, setNRespuestasNC] = useState(0);
    const [nRespuestasNA, setNRespuestasNA] = useState(0);

    useEffect(() => {
        setIsLoading(true);
        const handleOnline = () => setOnline(true);
        const handleOffline = () => setOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        setIsLoading(false);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    useEffect(() => {
        countPreguntas();
        countRespuestasSi();
        countRespuestasNo();
        countRespuestasNC();
        countRespuestasNA();
    }, [evaluacion]);

    useEffect(() => {
        if (online) {
            if (!sync) {
                syncAuditoria();
            } else {
                checkAuditoriaRealizadaServer();
            }
        }
    }, [online]);

    const countPreguntas = () => {
        let contador = 0;
        const grupos = evaluacion?.grupos || [];
        grupos.forEach((grupo) => {
            const preguntas = grupo?.preguntas || [];
            preguntas.forEach((pregunta) => {
                if (pregunta && pregunta.tipo_id === 2) {
                    contador++;
                }
            });
        });
        setNPreguntas(contador);
    };

    const countRespuestasSi = () => {
        const respuestas = auditoriaRealizada?.respuestas || [];
        const filtered = respuestas.filter((x) => x && x.respuesta === 1);
        setNRespuestasSi(filtered.length);
    };

    const countRespuestasNo = () => {
        const respuestas = auditoriaRealizada?.respuestas || [];
        const filtered = respuestas.filter((x) => x && x.respuesta === 2);
        setNRespuestasNo(filtered.length);
    };

    const countRespuestasNC = () => {
        const respuestas = auditoriaRealizada?.respuestas || [];
        const filtered = respuestas.filter((x) => x && x.respuesta === 3);
        setNRespuestasNC(filtered.length);
    };

    const countRespuestasNA = () => {
        const respuestas = auditoriaRealizada?.respuestas || [];
        const filtered = respuestas.filter((x) => x && x.respuesta === 0);
        setNRespuestasNA(filtered.length);
    };

    const handleOpenDialog = () => {
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
    };

    const syncAuditoria = async () => {
        setSyncing(true);
        try {
            const response = await apiAuditoriaPost(storageConfig.serverUrl, auditoriaRealizada);
            if (response.status !== 200) {
                toast.error(`Error al sincronizar auditoria ID: ${auditoriaRealizada.uuid} ${response.statusText}`);
                return;
            }
            const dataServer = await response.json();
            if (!dataServer?.status) {
                toast.error(`Error al sincronizar auditoria ID: ${auditoriaRealizada.uuid} ${dataServer?.message || ''}`);
                return;
            }
            setSync(true);
            auditoriaRealizada.sync = true;
            auditoriaRealizada.server_id = dataServer.id;
            await updateSyncAuditoria(auditoriaRealizada.uuid, auditoriaRealizada.sync, auditoriaRealizada.server_id);
        } catch (error) {
            console.error(error);
            toast.error(`Error al sincronizar auditoria ID: ${auditoriaRealizada.uuid} ${error}`);
        } finally {
            setSyncing(false);
        }
    };

    const checkAuditoriaRealizadaServer = async () => {
        try {
            const response = await apiAuditoriaServer(auditoriaRealizada);
            const dataServer = await response.json();
            if (dataServer?.id) {
                auditoriaRealizada.server_id = dataServer.id;
            } else {
                auditoriaRealizada.sync = false;
                auditoriaRealizada.server_id = null;
                setSync(false);
            }
            await updateSyncAuditoria(auditoriaRealizada.uuid, auditoriaRealizada.sync, auditoriaRealizada.server_id);
        } catch (error) {
            console.error(error);
            toast.error(`Error al consultar auditoria ID: ${auditoriaRealizada.uuid} ${error}`);
            setSyncing(false);
        }
    }

    const deleteAuditoriaRealizada = (uuid) => {
        console.log(`Auditoria delete: ${uuid}`);
        const auditoriasRealizadas = JSON.parse(localStorage.getItem('auditoria'));
        const index = auditoriasRealizadas.findIndex((x) => x.uuid === uuid);
        auditoriasRealizadas.splice(index, 1);
        localStorage.setItem('auditoria', JSON.stringify(auditoriasRealizadas));
        setAuditoriasRealizada(auditoriasRealizadas);
        handleCloseDialog();
    };

    return (
        <>
            {isLoading ? (
                <>
                    <Paper
                        elevation={3}
                        sx={{
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            mb: 2,
                            p: 1,
                            width: '95%',
                        }}
                    >
                        <Alert
                            severity="info"
                            icon={<CircularProgress color="inherit" size={24}/>}
                            sx={{width: '100%'}}
                        >
                            Cargando...
                        </Alert>
                    </Paper>
                </>
            ) : (
                <>
                    {evaluacion ? (
                        <>
                            <Dialog
                                open={openDialog}
                                onClose={handleCloseDialog}
                                aria-labelledby="alert-dialog-title"
                                aria-describedby="alert-dialog-description"
                            >
                                <DialogTitle id="alert-dialog-title">
                                    {"¿Desea eliminar esta auditoría realizada?"}
                                </DialogTitle>
                                <DialogContent>
                                    <DialogContentText id="alert-dialog-description">
                                        Esta auditoría <b>({evaluacion.descripcion})</b> realizada el día
                                        <b>{stringToLocalDateTime(auditoriaRealizada.fecha)}</b>,
                                        no está sincronizada con el servidor y será eliminada de forma permanente,
                                        lo que implicará que no podrá ser recuperada.
                                        <br/>
                                        <br/>
                                        ¿Desea continuar?
                                    </DialogContentText>
                                </DialogContent>
                                <DialogActions>
                                    <Button onClick={handleCloseDialog}>Cancelar</Button>
                                    <Button onClick={() => deleteAuditoriaRealizada(auditoriaRealizada.uuid)}>
                                        Continuar
                                    </Button>
                                </DialogActions>
                            </Dialog>
                            <Card
                                raised={true}
                                elevation={3}
                                sx={{
                                    mb: 2,
                                    width: '95dvw',
                                    overflow: 'visible',
                                }}
                            >
                                <CardHeader
                                    title={`ID: ${auditoriaRealizada.uuid}`}
                                    sx={{
                                        py: 1,
                                        backgroundColor: 'background.secondary',
                                    }}
                                />
                                <CardContent sx={{py: 1}}>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Fecha de realización: </b>
                                        {stringToLocalDateTime(auditoriaRealizada.fecha)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Aplicada por: </b>
                                        {auditoriaRealizada.realizador}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Descripción: </b>
                                        {evaluacion.descripcion}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Tipo: </b>
                                        {evaluacion.tipo}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Categoría: </b>
                                        {evaluacion.categoria || "N/A"}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Subárea: </b>
                                        {auditoriaRealizada.subarea || "N/A"}
                                    </Typography>
                                    {nRespuestasNA > 0 && (
                                        <Alert
                                            severity="warning"
                                            sx={{
                                                my: 2
                                            }}
                                        >
                                            <b>Nota:</b> La auditoría contiene preguntas con la respuesta "No aplica"
                                            ({nRespuestasNA}).
                                            <Divider
                                                sx={{
                                                    my: 1,
                                                    opacity: 0.5,
                                                }}
                                            />
                                            Estas preguntas no se consideran para el cálculo de cumplimiento.
                                        </Alert>
                                    )}
                                    <Stack
                                        direction="row"
                                        divider={<Divider orientation="vertical" flexItem/>}
                                        spacing={2}
                                        sx={{
                                            display: 'flex',
                                            justifyContent: 'space-around',
                                            p: 2,
                                        }}
                                    >
                                        <CircularProgressWithLabel
                                            label="Cumple"
                                            value={nRespuestasSi}
                                            maxValue={nPreguntas - nRespuestasNA}
                                            color="success"
                                        />
                                        <CircularProgressWithLabel
                                            label="No cumple"
                                            value={nRespuestasNo}
                                            maxValue={nPreguntas - nRespuestasNA}
                                            color="error"
                                        />
                                        <CircularProgressWithLabel
                                            label="Corrección"
                                            value={nRespuestasNC}
                                            maxValue={nPreguntas - nRespuestasNA}
                                            color="warning"
                                        />
                                    </Stack>
                                </CardContent>
                                <CardActions
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'space-around',
                                        backgroundColor: 'light.main',
                                    }}
                                >
                                    {!sync && (
                                        <Button
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            alt="Eliminar"
                                            startIcon={<DeleteIcon/>}
                                            onClick={handleOpenDialog}
                                        >
                                            Eliminar
                                        </Button>
                                    )}
                                    {syncing ? (
                                        <CircularProgress size={24}/>
                                    ) : (
                                        <>
                                            {sync ? (
                                                <Button
                                                    size="small"
                                                    variant="text"
                                                    color="success"
                                                >
                                                    <CloudDoneIcon/>
                                                </Button>
                                            ) : (
                                                <Button
                                                    size="small"
                                                    variant="contained"
                                                    color="warning"
                                                    alt="Sincronizar"
                                                    startIcon={<CloudSyncIcon/>}
                                                    onClick={syncAuditoria}
                                                    disabled={!navigator.onLine}
                                                >
                                                    Sincronizar
                                                </Button>
                                            )}
                                        </>
                                    )}
                                    <Link to={`/auditoria/realizada/ver/${auditoriaRealizada.uuid}`}>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            alt="Ver"
                                            startIcon={<VisibilityIcon/>}
                                            sx={{
                                                backgroundColor: 'primary.main',
                                            }}
                                        >
                                            Ver
                                        </Button>
                                    </Link>
                                </CardActions>
                            </Card>
                        </>
                    ) : (
                        <>
                            <Paper
                                elevation={3}
                                sx={{
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    mb: 2,
                                    p: 1,
                                }}
                            >
                                <Alert severity="warning">
                                    La auditoría realizada <strong>ID: {auditoriaRealizada.uuid}</strong> no se
                                    encuentra en la base de datos o esta deshabilitada
                                    <br/>
                                    <em>
                                        <strong>Servidor: </strong>
                                        {storageConfig.serverUrl}
                                    </em>
                                </Alert>
                            </Paper>
                        </>
                    )}
                </>
            )}
        </>
    );
}
