import {useEffect, useState} from 'react';
import {useParams, useNavigate} from 'react-router-dom';
import {
    Box,
    Container,
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Divider,
    Paper,
    Stack,
    ImageList,
    ImageListItem,
    Alert,
    CircularProgress
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import CircleIcon from '@mui/icons-material/Circle';
import {
    getConfigFromStorage,
    stringToLocalDateTime,
    getEvaluacionFromStorage,
    getAuditoriaFromStorage,
    getTrabajadorFromStorage,
    getCriticidadFromStorage,
} from '../functions/functions';
import {createImageUrls} from '../functions/storage';
import {AuditoriaRespuesta} from '../components/AuditoriaRespuesta';

export function ViewAuditoriaRealizadaPage() {
    const {uuid} = useParams();
    const [auditoria, setAuditoria] = useState(null);
    const [imagenes, setImagenes] = useState([]);
    const navigate = useNavigate();
    const storageConfig = getConfigFromStorage();

    useEffect(() => {
        document.title = 'Ver auditoría realizada';
        window.scrollTo(0, 0);
        if (!storageConfig.userToken) return navigate('/config');
        if (!storageConfig.empresaID) return navigate('/empresa');

        let objectUrls = [];
        let cancelled = false;
        getAuditoriaFromStorage(uuid)
            .then((data) => {
                if (!data || cancelled) return;
                setAuditoria(data);
                objectUrls = createImageUrls(data.imagenes);
                setImagenes(objectUrls);
            })
            .catch((error) => {
                console.error('Error al cargar la auditoría:', error);
            });

        return () => {
            cancelled = true;
            for (const url of objectUrls) {
                URL.revokeObjectURL(url);
            }
        };
    }, [uuid]);

    const evaluacion = auditoria ? getEvaluacionFromStorage(auditoria.evaluacion_id) : null;

    const getAplicada = () => {
        let aplicada = undefined;
        switch (evaluacion.tipo_id) {
            case 2:
                switch (evaluacion.categoria_id) {
                    case 1:
                        aplicada = `Trabajador (${auditoria.trabajador})`;
                        break;
                    case 2:
                        aplicada = `Maquinaria (${auditoria.maquinaria})`;
                        break;
                    case 3:
                        aplicada = `Herramienta (${auditoria.herramienta})`;
                        break;
                    case 4:
                        aplicada = `Equipo (${auditoria.equipo})`;
                        break;
                    case 5:
                        aplicada = `Instalación (${auditoria.instalacion})`;
                        break;
                    case 6:
                        aplicada = `Trasporte (${auditoria.transporte})`;
                        break;
                    case 7:
                        aplicada = `Equipo de emergencia (${auditoria.equipo_emergencia})`;
                        break;
                    default:
                        aplicada = 'No aplica';
                        break;
                }
                break;
            case 3:
                aplicada = `Sucursal (${auditoria.sucursal})`;
                break;
            case 4:
                aplicada = `Faena (${auditoria.faena})`;
                break;
            case 5:
                aplicada = `Contratista (${auditoria.contratista})`;
                break;
            default:
                break;
        }
        return aplicada;
    };

    if (!auditoria) {
        return (
            <Box
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '100vh',
                }}
            >
                <CircularProgress/>
            </Box>
        );
    }

    if (!evaluacion) {
        return (
            <Box
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '100vh',
                    p: 2,
                }}
            >
                <Alert severity="warning">
                    La auditoría <strong>ID: {auditoria.uuid}</strong> no se encuentra en la base de datos o su
                    evaluación no está disponible.
                </Alert>
            </Box>
        );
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
                    <Typography
                        variant="h6"
                        component="div"
                        sx={{
                            flexGrow: 1
                        }}
                    >
                        Auditoria realizada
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
                    px: 2,
                    pb: 2,
                    backgroundColor: 'background.primary',
                }}
            >
                <Paper
                    elevation={3}
                    sx={{
                        width: '100%',
                        backgroundColor: 'white',
                        mb: 2,
                        borderTopLeftRadius: 4,
                        borderTopRightRadius: 4,
                    }}
                >
                    <Container
                        sx={{
                            textAlign: 'center',
                            p: 2,
                            backgroundColor: 'secondary.main',
                        }}
                    >
                        <Typography
                            variant="h6"
                            component="div"
                            sx={{
                                color: 'secondary.contrastText'
                            }}
                        >
                            Antecedentes de la auditoría
                        </Typography>
                    </Container>
                    <Container
                        sx={{
                            textAlign: 'left',
                            p: 2,
                        }}
                    >
                        <Typography variant="body2" component="div">
                            <strong>Fecha de realización:</strong> {stringToLocalDateTime(auditoria.fecha)}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Aplicada por:</strong> {auditoria.realizador}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>ID:</strong> {auditoria.uuid}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Descripción:</strong> {evaluacion.descripcion}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Tipo:</strong> {evaluacion.tipo}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Categoría:</strong> {evaluacion.categoria || 'No aplica'}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Subárea:</strong> {auditoria.subarea}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Aplicada a:</strong> {getAplicada()}
                        </Typography>
                        <Typography variant="body2" component="div">
                            <strong>Operador:</strong> {auditoria.operador || 'No aplica'}
                        </Typography>
                    </Container>
                    <Paper
                        variant="outlined"
                        sx={{
                            backgroundColor: 'white',
                            m: 2,
                        }}
                    >
                        <Typography
                            variant="h6"
                            sx={{
                                textAlign: 'center',
                                mb: 2,
                                backgroundColor: 'secondary.main',
                            }}
                        >
                            Simbología
                        </Typography>
                        <Stack
                            direction="row"
                            divider={<Divider orientation="vertical" flexItem/>}
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}
                        >
                            <Container
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'start',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    height: '64px',
                                    p: 0,
                                }}
                            >
                                <CheckCircleIcon fontSize="small" color="success"/>
                                <Typography variant="body2" component="em">Cumple</Typography>
                            </Container>
                            <Container
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'start',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    height: '64px',
                                    p: 0,
                                }}
                            >
                                <CancelIcon fontSize="small" color="error"/>
                                <Typography variant="body2" component="em">No cumple</Typography>
                            </Container>
                            <Container
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'start',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    height: '64px',
                                    p: 0,
                                }}
                            >
                                <RemoveCircleIcon fontSize="small" color="warning"/>
                                <Typography variant="body2" component="em">Corrección</Typography>
                            </Container>
                            <Container
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'start',
                                    alignItems: 'center',
                                    textAlign: 'center',
                                    height: '64px',
                                    p: 0,
                                }}
                            >
                                <CircleIcon fontSize="small" color="grey"/>
                                <Typography variant="body2" component="em">No aplica</Typography>
                            </Container>
                        </Stack>
                    </Paper>
                </Paper>
                {evaluacion.grupos?.map((grupo) => (
                    <Paper
                        key={grupo.id}
                        elevation={3}
                        sx={{
                            width: '100%',
                            backgroundColor: 'white',
                            mb: 2,
                            borderTopLeftRadius: 4,
                            borderTopRightRadius: 4,
                        }}
                    >
                        <Container
                            sx={{
                                textAlign: 'center',
                                p: 2,
                                backgroundColor: 'secondary.main',
                            }}
                        >
                            <Typography
                                variant="h6"
                                component="div"
                                sx={{color: 'secondary.contrastText'}}
                            >
                                {grupo.nombre}
                            </Typography>
                        </Container>
                        {grupo.preguntas?.map((pregunta) => (
                            <AuditoriaRespuesta
                                key={pregunta.id}
                                pregunta={pregunta}
                                auditoria={auditoria}
                            />
                        ))}
                    </Paper>
                ))}
                <Paper
                    elevation={3}
                    sx={{
                        width: '100%',
                        backgroundColor: 'white',
                        mb: 2,
                        borderTopLeftRadius: 4,
                        borderTopRightRadius: 4,
                    }}
                >
                    <Container
                        sx={{
                            textAlign: 'center',
                            p: 2,
                            backgroundColor: 'secondary.main',
                        }}
                    >
                        <Typography
                            variant="h6"
                            component="div"
                            sx={{
                                color: 'secondary.contrastText'
                            }}
                        >
                            Observaciones
                        </Typography>
                    </Container>
                    {auditoria.observaciones === '' ? (
                        <Container
                            sx={{
                                textAlign: 'center',
                                p: 2,
                            }}
                        >
                            <Typography
                                variant="body1"
                                component="div"
                                sx={{color: 'black'}}
                            >
                                No se registraron observaciones
                            </Typography>
                        </Container>
                    ) : (
                        <Container
                            sx={{
                                p: 2,
                            }}
                        >
                            <Typography
                                variant="body1"
                                component="div"
                                sx={{color: 'black'}}
                            >
                                {auditoria.observaciones}
                            </Typography>
                        </Container>
                    )}
                < /Paper>
                <Paper
                    elevation={3}
                    sx={{
                        width: '100%',
                        backgroundColor: 'white',
                        mb: 2,
                        borderTopLeftRadius: 4,
                        borderTopRightRadius: 4,
                    }}
                >
                    <Container
                        sx={{
                            textAlign: 'center',
                            p: 2,
                            backgroundColor: 'secondary.main',
                        }}
                    >
                        <Typography
                            variant="h6"
                            component="div"
                            sx={{
                                color: 'secondary.contrastText'
                            }}
                        >
                            Respaldo visual
                        </Typography>
                    </Container>
                    {(!imagenes || imagenes.length === 0) ? (
                        <Container
                            sx={{
                                p: 2,
                            }}
                        >
                            <Typography
                                variant="body1"
                                component="div"
                                sx={{color: 'black'}}>
                                No se registraron imágenes
                            </Typography>
                        </Container>
                    ) : (
                        <ImageList
                            cols={2}
                            rowHeight={164}
                            gap={8}
                            sx={{
                                px: 1,
                            }}
                        >
                            {imagenes.map((imagen, index) => {
                                const src = imagen?.url;
                                if (!src) return null;
                                return (
                                    <ImageListItem
                                        key={imagen.uuid || index}
                                        sx={{
                                            border: '1px solid #ccc',
                                        }}
                                    >
                                        <img
                                            srcSet={src}
                                            src={src}
                                            alt={`Imagen ${index + 1}`}
                                            style={{
                                                maxWidth: '100%',
                                                height: 'auto',
                                                aspectRatio: '1 / 1',
                                                objectFit: "contain",
                                            }}
                                        />
                                    </ImageListItem>
                                );
                            })}
                        </ImageList>
                    )}
                </Paper>
                <Paper
                    elevation={3}
                    sx={{
                        width: '100%',
                        backgroundColor: 'white',
                        mb: 2,
                        borderTopLeftRadius: 4,
                        borderTopRightRadius: 4,
                    }}
                >
                    <Container
                        sx={{
                            textAlign: 'center',
                            p: 2,
                            backgroundColor: 'secondary.main',
                        }}
                    >
                        <Typography
                            variant="h6"
                            component="div"
                            sx={{color: 'secondary.contrastText'}}>
                            Asignación de tareas
                        </Typography>
                    </Container>
                    {auditoria.tareas.length === 0 ? (
                        <Container
                            sx={{
                                textAlign: 'center',
                                p: 2,
                            }}
                        >
                            <Typography
                                variant="body1"
                                component="div"
                                sx={{color: 'black'}}>
                                No se registraron tareas
                            </Typography>
                        </Container>
                    ) : (
                        <>
                            {auditoria.tareas.map((tarea) => (
                                <Container
                                    sx={{
                                        p: 2,
                                    }}
                                >
                                    <Typography variant="body1" component="div">
                                        <b>Tarea:</b> {tarea.tarea}
                                    </Typography>
                                    <Typography variant="body1" component="div">
                                        <b>Descripción:</b> {tarea.descripcion}
                                    </Typography>
                                    <Typography variant="body1" component="div">
                                        <b>Supervisor:</b> {getTrabajadorFromStorage(tarea.supervisor_id)?.nombre}
                                    </Typography>
                                    <Typography variant="body1" component="div">
                                        <b>Responsable:</b> {getTrabajadorFromStorage(tarea.responsable_id)?.nombre}
                                    </Typography>
                                    <Typography variant="body1" component="div">
                                        <b>Criticidad:</b> {getCriticidadFromStorage(tarea.criticidad_id)?.nivel}
                                    </Typography>
                                    <Typography variant="body1" component="div">
                                        <b>Fecha de cierre:</b> {tarea.fecha_cierre}
                                    </Typography>
                                    <Divider
                                        sx={{
                                            my: 2,
                                        }}
                                    />
                                </Container>
                            ))}
                        </>
                    )}
                </Paper>
            </Box>
        </Box>
    );
}
