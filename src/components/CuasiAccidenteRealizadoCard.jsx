import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'react-toastify';
import {
    Alert,
    Button,
    Card,
    CardActions,
    CardContent, CardHeader,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Paper,
    Typography,
} from '@mui/material';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudSyncIcon from '@mui/icons-material/CloudSync';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import {getConfigFromStorage, getDondeAplica, stringToLocalDateTime, updateSyncCuasiAccidente} from '../functions/functions';
import {apiCuasiAccidentePost} from '../functions/api';

export function CuasiAccidenteRealizadoCard({cuasiAccidente, setCuasiAccidentes}) {
    const storageConfig = getConfigFromStorage();
    const [isLoading, setIsLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [online, setOnline] = useState(navigator.onLine);
    const [sync, setSync] = useState(cuasiAccidente.sync);
    const [syncing, setSyncing] = useState(false);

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

    }, [cuasiAccidente]);

    useEffect(() => {
        if (!sync && online) {
            syncCuasiAccidente();
        }
    }, [online]);

    const handleOpenDialog = () => {
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
    };

    const syncCuasiAccidente = async () => {
        setSyncing(true);
        try {
            const response = await apiCuasiAccidentePost(storageConfig.serverUrl, cuasiAccidente);
            if (response.status !== 200) {
                toast.error(`Error al sincronizar cuasi-accidente ID: ${cuasiAccidente.uuid} ${response.statusText}`);
                return;
            }
            const dataServer = await response.json();
            setSync(true);
            cuasiAccidente.sync = true;
            await updateSyncCuasiAccidente(cuasiAccidente.uuid, dataServer?.id);
        } catch (error) {
            console.error(error);
            toast.error(`Error al sincronizar cuasi-accidente ID: ${cuasiAccidente.uuid} ${error}`);
        } finally {
            setSyncing(false);
        }
    };

    const deleteCuasiAccidente = (uuid) => {
        console.log(`CuasiAccidente delete: ${uuid}`);
        const cuasiAccidentes = JSON.parse(localStorage.getItem('cuasiaccidente'));
        const index = cuasiAccidentes.findIndex((x) => x.uuid === uuid);
        cuasiAccidentes.splice(index, 1);
        localStorage.setItem('cuasiaccidente', JSON.stringify(cuasiAccidentes));
        setCuasiAccidentes(cuasiAccidentes);
        handleCloseDialog();
    };

    return (<>
            {isLoading ? (<>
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
                </>) : (<>
                    {cuasiAccidente ? (<>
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
                                        Este cuasi-accidente <b>({cuasiAccidente.uuid})</b> realizado el día
                                        <b>{stringToLocalDateTime(cuasiAccidente.fecha)}</b>,
                                        no está sincronizada con el servidor y será eliminada de forma permanente,
                                        lo que implicará que no podrá ser recuperado.
                                        <br/>
                                        <br/>
                                        ¿Desea continuar?
                                    </DialogContentText>
                                </DialogContent>
                                <DialogActions>
                                    <Button onClick={handleCloseDialog}>Cancelar</Button>
                                    <Button onClick={() => deleteCuasiAccidente(cuasiAccidente.uuid)}>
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
                                    title={`ID: ${cuasiAccidente.uuid}`}
                                    sx={{
                                        py: 1,
                                        backgroundColor: 'background.secondary',
                                    }}
                                />
                                <CardContent sx={{py: 1}}>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Fecha de realización: </b>
                                        {stringToLocalDateTime(cuasiAccidente.fecha)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Realizada por: </b>
                                        {cuasiAccidente.realizador}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Fecha/Hora de ocurrencia: </b>
                                        {stringToLocalDateTime(cuasiAccidente.fecha)}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Descripción: </b>
                                        {cuasiAccidente.descripcion}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Aplicada a: </b>
                                        {getDondeAplica(cuasiAccidente)})
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Subárea: </b>
                                        {cuasiAccidente.subarea || "N/A"}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mb: 1}}>
                                        <b>Lugar: </b>
                                        {cuasiAccidente.lugar || "N/A"}
                                    </Typography>
                                </CardContent>
                                <CardActions
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'space-around',
                                        backgroundColor: 'light.main',
                                    }}
                                >
                                    {!sync && (<Button
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            alt="Eliminar"
                                            startIcon={<DeleteIcon/>}
                                            onClick={handleOpenDialog}
                                        >
                                            Eliminar
                                        </Button>)}
                                    {syncing ? (<CircularProgress size={24}/>) : (<>
                                            {sync ? (<Button
                                                    size="small"
                                                    variant="text"
                                                    color="success"
                                                >
                                                    <CloudDoneIcon/>
                                                </Button>) : (<Button
                                                    size="small"
                                                    variant="contained"
                                                    color="warning"
                                                    alt="Sincronizar"
                                                    startIcon={<CloudSyncIcon/>}
                                                    onClick={syncCuasiAccidente}
                                                    disabled={!navigator.onLine}
                                                >
                                                    Sincronizar
                                                </Button>)}
                                        </>)}
                                    <Link to={`/cuasiaccidente/ver/${cuasiAccidente.uuid}`}>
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
                        </>) : (<>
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
                                    El cuasi-accidente <strong>ID: {cuasiAccidente.uuid}</strong> no se
                                    encuentra en la base de datos o esta deshabilitada
                                    <br/>
                                    <em>
                                        <strong>Servidor: </strong>
                                        {storageConfig.serverUrl}
                                    </em>
                                </Alert>
                            </Paper>
                        </>)}
                </>)}
        </>);
}
