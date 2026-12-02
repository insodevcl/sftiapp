import {useState, useEffect, useRef} from 'react';
import {useParams, useNavigate} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {toast} from 'react-toastify';
import {
    Backdrop,
    CircularProgress,
    Box,
    Container,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Button,
    TextField,
    InputLabel,
    Divider,
    ButtonGroup,
    Paper, Autocomplete, Input,
} from '@mui/material';
import {LoadingButton} from '@mui/lab';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CancelIcon from '@mui/icons-material/Cancel';
import SaveIcon from '@mui/icons-material/Save';
import {
    getContratistaFromStorage,
    getFaenaFromStorage,
    getHerramientaFromStorage,
    getLugarFromStorage,
    getConfigFromStorage,
    getSubAreaFromStorage,
    getSucursalFromStorage,
    getTrabajadorFromStorage,
    getEvaluacionFromStorage,
    getRealizadorFromConfig,
    getPreguntaForEvaluacionFromStorage,
    generateUUIDForAuditoria,
    getEquipoFromStorage,
    getMaquinariaFromStorage,
    getTransporteFromStorage,
    getInstalacionFromStorage,
    getEquipoEmergenciaFromStorage,
} from '../functions/functions';
import {
    buildImagen,
    buildRegistro,
    buildRespuesta,
    buildTarea,
    saveImagenes,
    saveRegistro,
    saveRespuesta,
    saveTarea,
} from '../functions/storage';
import {syncAuditoriaCompleta} from '../functions/sync';
import {EvaluacionPregunta} from '../components/EvaluacionPregunta';
import {AuditoriaTareaCard} from '../components/AuditoriaTareaCard';
import DeleteIcon from "@mui/icons-material/Delete";

export function NewAuditoriaPage() {
    const {id} = useParams();
    const [evaluacion, setEvaluacion] = useState(null);
    const [realizador, setRealizador] = useState(null);
    const [storageConfig, setStorageConfig] = useState(null);
    const [sucursales, setSucursales] = useState([]);
    const [faenas, setFaenas] = useState([]);
    const [lugares, setLugares] = useState([]);
    const [areas, setAreas] = useState([]);
    const [subAreas, setSubAreas] = useState([]);
    const [trabajadores, setTrabajadores] = useState([]);
    const [herramientas, setHerramientas] = useState([]);
    const [equipos, setEquipos] = useState([]);
    const [maquinarias, setMaquinarias] = useState([]);
    const [transportes, setTransporte] = useState([]);
    const [instalaciones, setInstalaciones] = useState([]);
    const [equiposEmergencia, setEquiposEmergencia] = useState([]);
    const [contratistas, setContratistas] = useState([]);
    const [respuestas, setRespuestas] = useState([]);
    const [imagenes, setImagenes] = useState([]);
    const [tareas, setTareas] = useState([]);
    const [openLoading, setOpenLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [nPreguntas, setNPreguntas] = useState(0);
    const [nRespuestas, setNRespuestas] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const objectUrlsRef = useRef([]);
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        setValue,
        formState: {errors},
    } = useForm({
            defaultValues: {
                sucursal_id: null,
                faena_id: null,
                subarea_id: null,
                lugar_id: null,
                contratista_id: null,
                trabajador_id: null,
                herramienta_id: null,
                equipo_id: null,
                maquinaria_id: null,
                transporte_id: null,
                instalacion_id: null,
                equipo_emergencia_id: null,
                operador_id: null,
                servidor_id: null
            }
        }
    );

    useEffect(() => {
        document.title = 'Nueva Auditoría';
        window.scrollTo(0, 0);
        const ev = getEvaluacionFromStorage(id);
        setEvaluacion(ev);
        const real = getRealizadorFromConfig();
        setRealizador(real);
        const cfg = getConfigFromStorage();
        setStorageConfig(cfg);
        const storageTrabajadores = JSON.parse(localStorage.getItem('trabajador'));
        setTrabajadores(storageTrabajadores);
        const storageSucursales = JSON.parse(localStorage.getItem('sucursal'));
        setSucursales(storageSucursales);
        const storageFaenas = JSON.parse(localStorage.getItem('faena'));
        setFaenas(storageFaenas);
        const storageLugares = JSON.parse(localStorage.getItem('lugar'));
        setLugares(storageLugares);
        const storageAreas = JSON.parse(localStorage.getItem('area'));
        setAreas(storageAreas);
        const storageSubAreas = JSON.parse(localStorage.getItem('subarea')) || [];
        setSubAreas(storageSubAreas);
        const storageHerramientas = JSON.parse(localStorage.getItem('herramienta'));
        setHerramientas(storageHerramientas);
        const storageEquipos = JSON.parse(localStorage.getItem('equipo'));
        setEquipos(storageEquipos);
        const storageMaquinarias = JSON.parse(localStorage.getItem('maquinaria'));
        setMaquinarias(storageMaquinarias);
        const storageTransportes = JSON.parse(localStorage.getItem('transporte'));
        setTransporte(storageTransportes);
        const storageInstalaciones = JSON.parse(localStorage.getItem('instalacion'));
        setInstalaciones(storageInstalaciones);
        const storageEquiposEmergencia = JSON.parse(localStorage.getItem('equipo_emergencia'));
        setEquiposEmergencia(storageEquiposEmergencia);
        const storageContratistas = JSON.parse(localStorage.getItem('contratista'));
        setContratistas(storageContratistas);

        setTimeout(() => {
            setOpenLoading(false);
        }, 3000);
        setIsLoading(false);
    }, [id]);

    // Las imágenes se guardan como File (Blob) en IndexedDB. El object URL es
    // sólo para la vista previa y debe revocarse para no filtrar memoria.
    useEffect(() => {
        return () => {
            for (const url of objectUrlsRef.current) {
                URL.revokeObjectURL(url);
            }
            objectUrlsRef.current = [];
        };
    }, []);

    const handleImagesChange = (e) => {
        const files = e.target.files;
        if (!files) return;
        const fileArray = [];
        for (let file of files) {
            const url = URL.createObjectURL(file);
            objectUrlsRef.current.push(url);
            fileArray.push({
                name: file.name,
                type: file.type,
                size: file.size,
                blob: file,
                url,
            });
        }
        setImagenes((prev) => [...prev, ...fileArray]);
        e.target.value = null;
    };

    const removeImagen = (index) => {
        setImagenes((prev) => {
            const target = prev[index];
            if (target?.url) {
                URL.revokeObjectURL(target.url);
                objectUrlsRef.current = objectUrlsRef.current.filter((url) => url !== target.url);
            }
            return prev.filter((_, i) => i !== index);
        });
    };

    useEffect(() => {
        countPreguntas();
    }, [evaluacion]);

    useEffect(() => {
        if (nPreguntas === 0) return;
        if (nPreguntas < 25) {
            setOpenLoading(false);
        } else {
            setOpenLoading(true);
        }
    }, [nPreguntas]);

    useEffect(() => {
        setNRespuestas(countRespuestas());
    }, [respuestas]);

    const countPreguntas = () => {
        if (!evaluacion || !evaluacion.grupos) return;
        let n = 0;
        evaluacion.grupos.forEach((grupo) => {
            const preguntas = grupo?.preguntas || [];
            preguntas.forEach((pregunta) => {
                if (pregunta && pregunta.tipo_id === 2) {
                    n++;
                }
            });
        });
        setNPreguntas(n);
    };

    const countRespuestas = () => {
        return respuestas.filter((x) => x.respuesta !== null).length;
    };

    const handleOpenDialog = () => {
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
    };

    const onSubmit = handleSubmit(async (data) => {
        setSubmitting(true);
        if (nPreguntas !== nRespuestas) {
            setTimeout(() => {
                setSubmitting(false);
            }, 1000);
            return toast.warning('Por favor, responda todas las preguntas antes de continuar');
        }
        if (!realizador) {
            setSubmitting(false);
            return toast.error(
                'Su usuario no tiene un trabajador asociado en esta empresa. ' +
                'Por favor, contacte al administrador.'
            );
        }
        data['uuid'] = await generateUUIDForAuditoria();
        data['user_id'] = storageConfig.userID;
        data['fecha'] = new Date().toJSON();
        data['realizador'] = realizador.nombre;
        data['realizador_id'] = realizador.id;
        data['sucursal'] = getSucursalFromStorage(data.sucursal_id)?.nombre || null;
        data['faena'] = getFaenaFromStorage(data.faena_id)?.nombre || null;
        data['subarea'] = getSubAreaFromStorage(data.subarea_id)?.nombre || null;
        data['lugar'] = getLugarFromStorage(data.lugar_id)?.nombre || null;
        data['contratista'] = getContratistaFromStorage(data.contratista_id)?.nombre || null;
        data['trabajador'] = getTrabajadorFromStorage(data.trabajador_id)?.nombre || null;
        data['herramienta'] = getHerramientaFromStorage(data.herramienta_id)?.nombre || null;
        data['equipo'] = getEquipoFromStorage(data.equipo_id)?.nombre || null;
        data['maquinaria'] = getMaquinariaFromStorage(data.maquinaria_id)?.nombre || null;
        data['transporte'] = getTransporteFromStorage(data.transporte_id)?.nombre || null;
        data['instalacion'] = getInstalacionFromStorage(data.instalacion_id)?.nombre || null;
        data['equipo_emergencia'] = getEquipoEmergenciaFromStorage(data.equipo_emergencia_id)?.nombre || null;
        data['operador'] = getTrabajadorFromStorage(data.operador_id)?.nombre || null;
        data['empresa_id'] = storageConfig.empresaID;
        data['respuestas'] = respuestas;
        data['imagenes'] = imagenes;
        data['tareas'] = tareas;
        data['evaluacion_id'] = evaluacion.id;
        data['server_id'] = null;
        data['sync'] = false;

        try {
            await saveAuditoria(data);
        } catch (error) {
            console.error('Error al guardar la auditoría:', error);
            setSubmitting(false);
            return toast.error(
                'No se pudo guardar la auditoría. ' +
                'Es posible que el almacenamiento local esté lleno. Por favor, intente más tarde.'
            );
        }

        toast.success('Auditoría guardada');
        if (navigator.onLine) {
            return syncAuditoria(data.uuid);
        } else {
            return navigate('/');
        }
    });

    const saveAuditoria = async (data) => {
        const {respuestas: respuestasAudit, tareas: tareasAudit, imagenes: imagenesAudit, ...payload} = data;

        await saveRegistro(buildRegistro(payload));

        for (const respuesta of respuestasAudit) {
            await saveRespuesta(buildRespuesta(data.uuid, respuesta));
        }
        for (const tarea of tareasAudit) {
            await saveTarea(buildTarea(data.uuid, tarea));
        }
        if (imagenesAudit && imagenesAudit.length > 0) {
            await saveImagenes(imagenesAudit.map((imagen) => buildImagen(data.uuid, imagen)));
        }
    };

    const syncAuditoria = async (uuid) => {
        setOpenLoading(true);
        try {
            const result = await syncAuditoriaCompleta(uuid);
            if (!result.ok) {
                console.error('Error al sincronizar la auditoria:', result.errores);
                toast.error(
                    `La auditoría se guardó localmente, pero no se pudo sincronizar completa: ` +
                    result.errores.join('; ')
                );
            }
        } catch (error) {
            console.error('Error al sincronizar la auditoria:', error);
            toast.error('La auditoría se guardó localmente, pero no se pudo sincronizar.');
        }

        setTimeout(() => {
            setOpenLoading(false);
            return navigate('/');
        }, 1000);
    };

    const getPregunta = (pregunta_id) => {
        const pregunta = getPreguntaForEvaluacionFromStorage(evaluacion.id, pregunta_id);
        if (pregunta) {
            return pregunta.pregunta;
        } else {
            return 'Pregunta no encontrada';
        }
    };

    const getRespuesta = (id) => {
        return respuestas.find((x) => x.pregunta_id === id)?.respuesta || 0;
    };

    const updateRespuestas = (pregunta_id, respuesta) => {
        const index = respuestas.findIndex((x) => x.pregunta_id === pregunta_id);
        if (index > -1) {
            respuestas[index].respuesta = respuesta;
            setRespuestas([...respuestas]);
        } else {
            setRespuestas([
                ...respuestas,
                {
                    pregunta_id: pregunta_id,
                    respuesta: respuesta,
                    observacion: '',
                },
            ]);
        }
    };

    const updateObservacion = (pregunta_id, observacion) => {
        const index = respuestas.findIndex((x) => x.pregunta_id === pregunta_id);
        if (index > -1) {
            respuestas[index].observacion = observacion;
            setRespuestas([...respuestas]);
        }
    };

    const removeObservacion = (pregunta_id) => {
        const index = respuestas.findIndex((x) => x.pregunta_id === pregunta_id);
        if (index > -1) {
            respuestas[index].observacion = '';
            setRespuestas([...respuestas]);
        }
    };

    const updateTareas = (pregunta_id, tarea, descripcion, supervisor_id, responsable_id, criticidad_id, fecha_cierre) => {
        const index = tareas.findIndex((x) => x.pregunta_id === pregunta_id);
        if (index > -1) {
            tareas[index].tarea = tarea;
            tareas[index].descripcion = descripcion;
            tareas[index].supervisor_id = parseInt(supervisor_id);
            tareas[index].responsable_id = parseInt(responsable_id);
            tareas[index].criticidad_id = parseInt(criticidad_id);
            tareas[index].fecha_cierre = fecha_cierre;
            setTareas([...tareas]);
        } else {
            setTareas([
                ...tareas,
                {
                    pregunta_id: pregunta_id,
                    tarea: tarea,
                    descripcion: descripcion,
                    supervisor_id: parseInt(supervisor_id),
                    responsable_id: parseInt(responsable_id),
                    criticidad_id: parseInt(criticidad_id),
                    fecha_cierre: fecha_cierre,
                },
            ]);
        }
    };

    const removeTarea = (pregunta_id) => {
        const index = tareas.findIndex((x) => x.pregunta_id === pregunta_id);
        if (index > -1) {
            tareas.splice(index, 1);
            setTareas([...tareas]);
        }
    };

    const handleOption = (event, respuesta) => {
        const pregunta_id = parseInt(event.target.parentNode.dataset.id);
        updateRespuestas(pregunta_id, respuesta);
        switch (respuesta) {
            case 1:
                removeObservacion(pregunta_id);
                removeTarea(pregunta_id);
                break;
            case 2:
                updateObservacion(pregunta_id, '');
                updateTareas(pregunta_id, '', '', null, null, null, '');
                break;
            case 3:
                updateObservacion(pregunta_id, '');
                removeTarea(pregunta_id);
                break;
            case 0:
                updateObservacion(pregunta_id, '');
                removeTarea(pregunta_id);
                break;
            default:
                removeObservacion(pregunta_id);
                removeTarea(pregunta_id);
                break;
        }
    };

    const handleObservacion = (event) => {
        const pregunta_id = parseInt(event.target.dataset.id);
        const observacion = event.target.value;
        updateObservacion(pregunta_id, observacion);
    };

    const renderObservacion = (respuesta) => {
        return (
            <Container
                key={respuesta.pregunta_id}
                sx={{
                    mb: 2,
                    p: 2,
                    backgroundColor: 'white',
                    borderBottomLeftRadius: 2,
                    borderBottomRightRadius: 2,
                }}
            >
                <Typography variant="body2" sx={{mb: 2}}>
                    <b>Cumplimiento:</b> {getRespuesta(respuesta.pregunta_id) === 2 && `No cumple`}
                    {getRespuesta(respuesta.pregunta_id) === 3 && `Corrección`}
                    {getRespuesta(respuesta.pregunta_id) === 0 && `No Aplica`}
                </Typography>
                <Typography variant="body2" sx={{mb: 2}}>
                    <b>Descripción:</b> {getPregunta(respuesta.pregunta_id)}
                </Typography>
                <TextField
                    label="Observación"
                    multiline
                    rows={4}
                    fullWidth
                    onChange={handleObservacion}
                    inputProps={{
                        "data-id": respuesta.pregunta_id,
                    }}
                    sx={{mb: 2}}
                ></TextField>
                <Divider/>
            </Container>
        );
    };

    if (isLoading) {
        return (
            <Box sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '100vh'
            }}>
                <CircularProgress color="inherit"/>
            </Box>
        );
    }

    if (!realizador) {
        toast.error(
            'Su usuario no tiene un trabajador asociado en esta empresa. ' +
            'Por favor, contacte al administrador.'
        );
        return navigate('/');
    }

    if (!evaluacion) {
        toast.error('La evaluación solicitada no existe o no está disponible.');
        return navigate('/');
    }

    if (!storageConfig) {
        toast.error('No hay una sesión activa. Por favor, inicie sesión nuevamente.');
        return navigate('/config');
    }

    return (
        <>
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
                            onClick={handleOpenDialog}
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
                            Nueva auditoría
                        </Typography>
                    </Toolbar>
                </AppBar>
                <Dialog
                    open={openDialog}
                    onClose={handleCloseDialog}
                    aria-labelledby="alert-dialog-title"
                    aria-describedby="alert-dialog-description"
                >
                    <DialogTitle id="alert-dialog-title">{"¿Desea terminar la auditoría?"}</DialogTitle>
                    <DialogContent>
                        <DialogContentText id="alert-dialog-description">
                            Los cambios no guardados se perderán.
                            <br/>
                            <br/>
                            ¿Desea continuar?
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleCloseDialog}>Cancelar</Button>
                        <Button
                            onClick={() => {
                                navigate(-1);
                            }}
                        >
                            Continuar
                        </Button>
                    </DialogActions>
                </Dialog>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'start',
                        alignItems: 'center',
                        py: 8,
                        px: 2,
                        backgroundColor: 'background.primary',
                    }}
                >
                    <form onSubmit={onSubmit}
                          style={{width: "100%"}}>
                        <Paper
                            elevation={3}
                            sx={{
                                width: '100%',
                                backgroundColor: 'white',
                                mb: 2,
                            }}
                        >
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                    backgroundColor: 'secondary.main',
                                    borderTopLeftRadius: 4,
                                    borderTopRightRadius: 4,
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{
                                        color: 'secondary.contrastText'
                                    }}
                                >
                                    {evaluacion.descripcion}
                                </Typography>
                            </Container>
                            <Container
                                sx={{
                                    p: 2,
                                }}
                            >
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 1 && (
                                    <>
                                        <InputLabel id="id_label_trabajador">Trabajador</InputLabel>
                                        <Autocomplete
                                            name="trabajador"
                                            fullWidth
                                            loadingText="Buscando trabajadores..."
                                            options={trabajadores}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione un trabajador"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("trabajador_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 2 && (
                                    <>
                                        <InputLabel id="id_label_maquinaria">Maquinaria</InputLabel>
                                        <Autocomplete
                                            name="maquinaria"
                                            fullWidth
                                            loadingText="Buscando maquinarias..."
                                            options={maquinarias}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una maquinaria"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("maquinaria_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 3 && (
                                    <>
                                        <InputLabel id="id_label_herramienta">Herramienta</InputLabel>
                                        <Autocomplete
                                            name="herramienta"
                                            fullWidth
                                            loadingText="Buscando herramientas..."
                                            options={herramientas}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una herramienta"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("herramienta_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 4 && (
                                    <>
                                        <InputLabel id="id_label_equipo">Equipo</InputLabel>
                                        <Autocomplete
                                            name="equipo"
                                            fullWidth
                                            loadingText="Buscando equipos..."
                                            options={equipos}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione un equipo"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("equipo_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 5 && (
                                    <>
                                        <InputLabel id="id_label_instalacion">Instalación</InputLabel>
                                        <Autocomplete
                                            name="instalacion"
                                            fullWidth
                                            loadingText="Buscando instalaciones..."
                                            options={instalaciones}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una instalacion"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("instalacion_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 6 && (
                                    <>
                                        <InputLabel id="id_label_transporte">Transporte</InputLabel>
                                        <Autocomplete
                                            name="transporte"
                                            fullWidth
                                            loadingText="Buscando transportes..."
                                            options={transportes}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una transporte"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("transporte_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 2 && evaluacion.categoria_id === 7 && (
                                    <>
                                        <InputLabel id="id_label_equipo_emergencia">Equipo de emergencia</InputLabel>
                                        <Autocomplete
                                            name="equipo_emergencia"
                                            fullWidth
                                            loadingText="Buscando equipos de emergencia..."
                                            options={equiposEmergencia}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una equipo_emergencia"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("equipo_emergencia_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 3 && (
                                    <>
                                        <InputLabel id="id_label_sucursal">Sucursal</InputLabel>
                                        <Autocomplete
                                            name="sucursal"
                                            fullWidth
                                            loadingText="Buscando sucursales..."
                                            options={sucursales}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una sucursal"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("sucursal_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 4 && (
                                    <>
                                        <InputLabel id="id_label_faena">Faena</InputLabel>
                                        <Autocomplete
                                            name="faena"
                                            fullWidth
                                            loadingText="Buscando faenas..."
                                            options={faenas}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una faena"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("faena_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                {evaluacion.tipo_id === 5 && (
                                    <>
                                        <InputLabel id="id_label_contratista">Contratista</InputLabel>
                                        <Autocomplete
                                            name="contratista"
                                            fullWidth
                                            loadingText="Buscando contratistas..."
                                            options={contratistas}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una contratista"
                                                    variant="outlined"
                                                    required
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("contratista_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                        <InputLabel id="id_label_sucursal">Sucursal (opcional)</InputLabel>
                                        <Autocomplete
                                            name="sucursal"
                                            fullWidth
                                            loadingText="Buscando sucursales..."
                                            options={sucursales}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una sucursal"
                                                    variant="outlined"
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("sucursal_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                        <InputLabel id="id_label_faena">Faena (opcional)</InputLabel>
                                        <Autocomplete
                                            name="faena"
                                            fullWidth
                                            loadingText="Buscando faenas..."
                                            options={faenas}
                                            getOptionLabel={(option) => option.nombre}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    label="Seleccione una faena"
                                                    variant="outlined"
                                                />
                                            )}
                                            onChange={(_, value) => {
                                                if (value) {
                                                    setValue("faena_id", value.id);
                                                }
                                            }}
                                            sx={{
                                                mb: 2,
                                            }}
                                        />
                                    </>
                                )}
                                <InputLabel id="id_label_subarea">Subárea</InputLabel>
                                <Autocomplete
                                    name="subarea"
                                    fullWidth
                                    loadingText="Buscando subáreas..."
                                    options={subAreas}
                                    groupBy={(option => option.area)}
                                    getOptionLabel={(option) => option.nombre}
                                    renderInput={(params) => (
                                        <TextField
                                            {...params}
                                            label="Seleccione una subarea"
                                            variant="outlined"
                                            required
                                        />
                                    )}
                                    onChange={(_, value) => {
                                        if (value) {
                                            setValue("subarea_id", value.id);
                                        }
                                    }}
                                    sx={{
                                        mb: 2,
                                    }}
                                />
                                <InputLabel id="id_label_lugar">Lugar (opcional)</InputLabel>
                                <Autocomplete
                                    name="lugar"
                                    fullWidth
                                    loadingText="Buscando lugares..."
                                    options={lugares}
                                    getOptionLabel={(option) => option.nombre}
                                    renderInput={(params) => (
                                        <TextField
                                            {...params}
                                            label="Seleccione una lugar"
                                            variant="outlined"
                                        />
                                    )}
                                    onChange={(_, value) => {
                                        if (value) {
                                            setValue("lugar_id", value.id);
                                        }
                                    }}
                                    sx={{
                                        mb: 2,
                                    }}
                                />
                            </Container>
                        </Paper>
                        {evaluacion.grupos?.map((grupo) => (
                            <Paper
                                key={grupo.id}
                                elevation={3}
                                sx={{
                                    width: '100%',
                                    backgroundColor: 'white',
                                    mb: 2,
                                }}
                            >
                                <Container
                                    sx={{
                                        textAlign: 'center',
                                        p: 2,
                                        backgroundColor: 'secondary.main',
                                        borderTopLeftRadius: 4,
                                        borderTopRightRadius: 4,
                                    }}
                                >
                                    <Typography
                                        variant="h6"
                                        component="div"
                                        sx={{
                                            color: 'secondary.contrastText'
                                        }}
                                    >{grupo.nombre}</Typography>
                                </Container>
                                {grupo.preguntas?.map((pregunta) => (
                                    <EvaluacionPregunta
                                        key={pregunta.id}
                                        pregunta={pregunta}
                                        handleOption={handleOption}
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
                            }}
                        >
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                    backgroundColor: 'secondary.main',
                                    borderTopLeftRadius: 4,
                                    borderTopRightRadius: 4,
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{
                                        color: 'secondary.contrastText'
                                }}>
                                    Observaciones
                                </Typography>
                            </Container>
                            <Container
                                sx={{
                                    p: 2,
                                }}
                            >
                                <TextField
                                    label="Observaciones"
                                    multiline
                                    rows={4}
                                    fullWidth
                                    {...register("observaciones")}
                                ></TextField>
                            </Container>
                        </Paper>
                        <Paper
                            elevation={3}
                            sx={{
                                width: '100%',
                                backgroundColor: 'white',
                                mb: 2
                            }}
                        >
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                    backgroundColor: 'secondary.main',
                                    borderTopLeftRadius: 4,
                                    borderTopRightRadius: 4,
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{
                                        color: 'secondary.contrastText'
                                }}>
                                    Respaldo visual
                                </Typography>
                            </Container>
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                }}
                            >
                                <Input
                                    type="file"
                                    inputProps={{
                                        accept: "image/*",
                                        multiple: true
                                    }}
                                    onChange={handleImagesChange}
                                />
                            </Container>
                            <Divider/>
                            <Container
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(2, 1fr)',
                                    gap: 1,
                                    p: 1,
                                    mb: 2,
                                }}
                            >
                                {imagenes.map((imagen, index) => (
                                    <Box
                                        key={index}
                                        sx={{
                                            position: 'relative',
                                            border: '1px solid #ccc',
                                        }}
                                    >
                                        <img
                                            src={imagen.url}
                                            alt={`Imagen ${index + 1}`}
                                            style={{
                                                width: "100%",
                                                height: 'auto',
                                                objectFit: "cover",
                                            }}
                                        />
                                        <IconButton
                                            onClick={() => removeImagen(index)}
                                            sx={{
                                                position: 'absolute',
                                                top: 0,
                                                right: 0,
                                                color: 'white',
                                                backgroundColor: 'rgba(0,0,0,0.5)',
                                            }}
                                        >
                                            <DeleteIcon/>
                                        </IconButton>
                                    </Box>
                                ))}
                            </Container>
                        </Paper>
                        <Paper
                            elevation={3}
                            sx={{
                                width: '100%',
                                backgroundColor: 'white',
                                mb: 2,
                            }}
                        >
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                    backgroundColor: 'secondary.main',
                                    borderTopLeftRadius: 4,
                                    borderTopRightRadius: 4,
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{
                                        color: 'secondary.contrastText'
                                }}>
                                    Observaciones por pregunta
                                </Typography>
                            </Container>
                            {respuestas.filter((x) => x.respuesta !== 1).length === 0 ? (
                                <Container
                                    sx={{
                                        textAlign: 'center',
                                        p: 2,
                                    }}
                                >
                                    <Typography variant="body1" component="div" sx={{color: 'black'}}>
                                        No se registran observaciones
                                    </Typography>
                                </Container>
                            ) : (
                                <>
                                    {respuestas
                                        .filter((x) => x.respuesta !== 1)
                                        .map((respuesta) => renderObservacion(respuesta))}
                                </>
                            )}
                        </Paper>
                        <Paper
                            elevation={3}
                            sx={{
                                width: '100%',
                                backgroundColor: 'white',
                                mb: 2,
                            }}
                        >
                            <Container
                                sx={{
                                    textAlign: 'center',
                                    p: 2,
                                    backgroundColor: 'secondary.main',
                                    borderTopLeftRadius: 4,
                                    borderTopRightRadius: 4,
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    component="div"
                                    sx={{
                                        color: 'secondary.contrastText'
                                    }}
                                >
                                    Asignación de tareas
                                </Typography>
                            </Container>
                            {tareas.length === 0 ? (
                                <Container
                                    sx={{
                                        textAlign: 'center',
                                        p: 2,
                                    }}
                                >
                                    <Typography
                                        variant="body1"
                                        component="div"
                                        sx={{
                                            color: 'black'
                                        }}
                                    >
                                        No se registran tareas
                                    </Typography>
                                </Container>
                            ) : (
                                <>
                                    {tareas?.map((tarea) => (
                                        <AuditoriaTareaCard
                                            key={tarea.pregunta_id}
                                            tarea={tarea}
                                            updateTareas={updateTareas}
                                            getPregunta={getPregunta}
                                        />
                                    ))}
                                </>
                            )}
                        </Paper>
                        <Divider/>
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <ButtonGroup
                                variant="contained"
                                color="light"
                                aria-label="contained primary button group"
                                fullWidth
                                sx={{mb: 2}}
                            >
                                <Button
                                    type="button"
                                    alt="Cancelar"
                                    color="error"
                                    startIcon={<CancelIcon/>}
                                    onClick={handleOpenDialog}
                                >
                                    Cancelar
                                </Button>
                                <LoadingButton
                                    type="submit"
                                    variant="contained"
                                    color="success"
                                    endIcon={<SaveIcon/>}
                                    loading={submitting}
                                    loadingPosition="end"
                                >
                                    Guardar
                                </LoadingButton>
                            </ButtonGroup>
                        </Box>
                    </form>
                </Box>
            </Box>
            <Backdrop
                open={openLoading}
                sx={{
                    color: 'white',
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                }}
            >
                <CircularProgress color="inherit"/>
            </Backdrop>
        </>
    );
}
