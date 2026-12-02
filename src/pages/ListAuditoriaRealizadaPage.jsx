import {useState, useEffect} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'react-toastify';
import {Box, AppBar, Toolbar, Paper, IconButton, Typography, Skeleton} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import {AuditoriaRealizadaCard} from '../components/AuditoriaRealizadaCard';
import {
    getAllAuditoriaFromStorage,
    getConfigFromStorage,
} from '../functions/functions';

export function ListAuditoriaRealizadaPage() {
    const [auditoriasRealizada, setAuditoriasRealizada] = useState(undefined);
    const navigate = useNavigate();
    const storageConfig = getConfigFromStorage();

    useEffect(() => {
        document.title = 'Auditorias realizadas';
        window.scrollTo(0, 0);
        if (!storageConfig.userToken) return navigate('/config');
        if (!storageConfig.empresaID) return navigate('/empresa');
        setTimeout(() => {
            searchAuditorias();
        }, 200);
    }, []);

    const searchAuditorias = async () => {
        try {
            const auditorias = await getAllAuditoriaFromStorage(storageConfig.empresaID);
            setAuditoriasRealizada(auditorias);
        } catch (error) {
            console.error('Error al cargar las auditorías realizadas:', error);
            toast.error('Error al cargar las auditorías realizadas. Por favor, intente más tarde.');
        }
    }

    return (
        <Box sx={{flexGrow: 1}}>
            <AppBar position="fixed">
                <Toolbar
                    variant="dense"
                    sx={{
                        backgroundColor: 'primary.main',
                    }}
                >
                    <IconButton
                        edge="start"
                        size="large"
                        color="inherit"
                        aria-label="volver"
                        onClick={() => navigate(-1)}
                        sx={{mr: 2}}
                    >
                        <ArrowBackIcon/>
                    </IconButton>
                    <Typography variant="h6" component="div" sx={{flexGrow: 1}}>
                        Auditorias realizadas
                    </Typography>
                </Toolbar>
            </AppBar>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'start',
                    alignItems: 'center',
                    pt: 8,
                    px: 1,
                    pb: 2,
                    backgroundColor: 'background.primary',
                }}
            >
                {!auditoriasRealizada ? (
                    <Paper
                        elevation={3}
                        sx={{
                            width: '90%',
                            p: 2,
                            textAlign: 'center',
                        }}
                    >
                        <Skeleton
                            height={60}
                        />
                        <Skeleton width="60%"/>
                        <Skeleton width="40%"/>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'end',
                                pt: 2,
                            }}
                        >
                            <Skeleton
                                variant="rounded"
                                width="30%"
                                height={30}
                            />
                        </Box>
                    </Paper>
                ) : (
                    auditoriasRealizada.length === 0 ? (
                        <Paper
                            elevation={3}
                            sx={{
                                width: '85dvw',
                                p: 2,
                                textAlign: 'center',
                            }}
                        >
                            <AssignmentTurnedInIcon sx={{fontSize: 64}}/>
                            <Typography variant="h6" sx={{color: 'black'}}>
                                Sin auditorias realizadas.
                            </Typography>
                        </Paper>
                    ) : (
                        [...auditoriasRealizada].reverse().map((auditoriaRealizada) => (
                            <AuditoriaRealizadaCard
                                key={auditoriaRealizada.uuid}
                                auditoriaRealizada={auditoriaRealizada}
                                setAuditoriasRealizada={setAuditoriasRealizada}
                            />
                        ))
                    )
                )}
            </Box>
        </Box>
    );
}
