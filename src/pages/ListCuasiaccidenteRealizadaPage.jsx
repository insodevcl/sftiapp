import {useState, useEffect} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {Box, AppBar, Toolbar, Paper, IconButton, Typography, Skeleton, Button} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import {CuasiAccidenteRealizadoCard} from '../components/CuasiAccidenteRealizadoCard';
import {getAllCuasiAccidenteFromStorage, getConfigFromStorage} from '../functions/functions';
import AddCircleIcon from "@mui/icons-material/AddCircle";

export function ListCuasiAccidentePage() {
    const [cuasiAccidentes, setCuasiAccidentes] = useState(undefined);
    const navigate = useNavigate();
    const storageConfig = getConfigFromStorage();

    useEffect(() => {
        document.title = 'Cuasi-accidentes realizados';
        window.scrollTo(0, 0);
        if (!storageConfig.userToken) return navigate('/config');
        if (!storageConfig.empresaID) return navigate('/empresa');
        setTimeout(() => {
            searchCuasiAccidentes();
        }, 200);
    }, []);

    const searchCuasiAccidentes = () => {
        const cuasiAccidentes = getAllCuasiAccidenteFromStorage(storageConfig.empresaID);
        setCuasiAccidentes(cuasiAccidentes);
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
                        Cuasi-accidentes realizados
                    </Typography>
                </Toolbar>
            </AppBar>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'start',
                    alignItems: 'center',
                    pt: 6,
                    pb: 2,
                    backgroundColor: 'background.primary',
                }}
            >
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
                    <Link to={`/cuasiaccidente/crea/`}>
                        <Button
                            size="small"
                            variant="contained"
                            alt="Nuevo cuasi-accidente"
                            startIcon={<AddCircleIcon/>}
                            sx={{
                                backgroundColor: 'primary.main',
                            }}
                        >
                            Nuevo cuasi-accidente
                        </Button>
                    </Link>
                </Paper>
                {!cuasiAccidentes ? (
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
                    cuasiAccidentes.length === 0 ? (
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
                                Sin cuasi-accidente realizados.
                            </Typography>
                        </Paper>
                    ) : (
                        [...cuasiAccidentes].reverse().map((cuasiAccidente) => (
                            <CuasiAccidenteRealizadoCard
                                key={cuasiAccidente.uuid}
                                cuasiAccidente={cuasiAccidente}
                                setCuasiAccidentes={setCuasiAccidentes}
                            />
                        ))
                    )
                )}
            </Box>
        </Box>
    );
}
