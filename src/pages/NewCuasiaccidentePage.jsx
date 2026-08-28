import {useEffect, useState} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {toast} from 'react-toastify';
import {
    Alert,
    AppBar,
    Autocomplete,
    Backdrop,
    Box,
    Button,
    ButtonGroup,
    CircularProgress,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Divider,
    IconButton,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    TextField,
    Toolbar,
    Typography,
} from '@mui/material';
import {LoadingButton} from '@mui/lab';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import SaveIcon from '@mui/icons-material/Save';
import {
    generateUUIDForCuasiAccidente,
    getConfigFromStorage,
    getContratistaFromStorage,
    getCriticidadFromStorage,
    getFaenaFromStorage,
    getHerramientaFromStorage,
    getLugarFromStorage,
    getPeligroFromStorage,
    getRealizadorFromConfig,
    getSubAreaFromStorage,
    getSucursalFromStorage,
    getTrabajadorFromStorage,
    updateSyncCuasiAccidente,
    getEquipoFromStorage,
    getMaquinariaFromStorage,
    getTransporteFromStorage,
} from '../functions/functions';
import {CuasiAccidenteTrabajadorCard} from '../components/CuasiAccidenteTrabajadorCard';
import {AuditoriaTareaCard} from '../components/AuditoriaTareaCard';
import {apiCuasiAccidentePost} from '../functions/api';

export function NewCuasiaccidentePage() {
    const {id} = useParams();
    const [realizador, setRealizador] = useState(null);
    const [storageConfig, setStorageConfig] = useState(null);
    const [dondeAplica, setDondeAplica] = useState(1);
    const [criticidades, setCriticidades] = useState([]);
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
    const [contratistas, setContratistas] = useState([]);
    const [peligros, setPeligros] = useState([]);
    const [tareas, setTareas] = useState([]);
    const [openLoading, setOpenLoading] = useState(true);
    const [openDialog, setOpenDialog] = useState(false);
    const [submitting, setSubmitting] = useState(false);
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
        document.title = 'Nuevo Cuasi-accidente';
        // window.scrollTo(0, 0);
        const real = getRealizadorFromConfig();
        setRealizador(real);
        const cfg = getConfigFromStorage();
        setStorageConfig(cfg);
        const storageSucursales = JSON.parse(localStorage.getItem('sucursal'));
        setSucursales(storageSucursales);
        const storageFaenas = JSON.parse(localStorage.getItem('faena'));
        setFaenas(storageFaenas);
        const storageLugares = JSON.parse(localStorage.getItem('lugar'));
        setLugares(storageLugares);
        const storageAreas = JSON.parse(localStorage.getItem('area'));
        setAreas(storageAreas);
        const storageSubAreas = JSON.parse(localStorage.getItem('subarea'));
        setSubAreas(storageSubAreas);
        const storageHerramientas = JSON.parse(localStorage.getItem('herramienta'));
        setHerramientas(storageHerramientas);
        const storageEquipos = JSON.parse(localStorage.getItem('equipo'));
        setEquipos(storageEquipos);
        const storageMaquinarias = JSON.parse(localStorage.getItem('maquinaria'));
        setMaquinarias(storageMaquinarias);
        const storageTransportes = JSON.parse(localStorage.getItem('transporte'));
        setTransporte(storageTransportes);
        const storageContratistas = JSON.parse(localStorage.getItem('contratista'));
        setContratistas(storageContratistas);
        const storagePeligros = JSON.parse(localStorage.getItem('peligro'));
        setPeligros(storagePeligros);
        const storageCriticidades = JSON.parse(localStorage.getItem('todo_criticidad'));
        setCriticidades(storageCriticidades);

        setTimeout(() => {
            setOpenLoading(false);
        }, 1000);
    }, []);

    const handleOpenDialog = () => {
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
    };

    const onSubmit = handleSubmit((data) => {
        setSubmitting(true);
        data['uuid'] = generateUUIDForCuasiAccidente();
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
        data['peligro'] = getPeligroFromStorage(data.peligro_id)?.nombre || null;
        data['probabilidad_ocurrencia'] = getCriticidadFromStorage(data.probabilidad_ocurrencia_id)?.nombre || null;
        data['gravedad_potencial'] = getCriticidadFromStorage(data.gravedad_potencial_id)?.nombre || null;
        data['criticidad'] = getCriticidadFromStorage(data.criticidad_id)?.nombre || null;
        data['empresa_id'] = storageConfig.empresaID;
        data['tareas'] = tareas;
        data['sync'] = false;
        const storageCuasiAccidente = JSON.parse(localStorage.getItem('cuasiaccidente')) || [];
        storageCuasiAccidente.push(data);
        localStorage.setItem('cuasiaccidente', JSON.stringify(storageCuasiAccidente));
        toast.success('Cuasi-accidente guardado');
        if (navigator.onLine) {
            return syncCuasiAccidente(data);
        } else {
            return navigate('/');
        }
    });

    const syncCuasiAccidente = async (data) => {
        setOpenLoading(true);
        await apiCuasiAccidentePost(storageConfig.serverUrl, data)
            .then(response => {
                if (response.status === 200) {
                    return response.json()
                } else {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            })
            .then((server_data) => {
                if (server_data.status) {
                    updateSyncCuasiAccidente(data.uuid, server_data.id);
                }
            })
            .catch((error) => {
                console.error('Error al sincronizar el cuasi-accidente:', error);
            });
        setTimeout(() => {
            setOpenLoading(false);
            return navigate('/');
        }, 1000);
    };

    const handleAddTrabajador = () => {
        const newTrabajador = {
            id: Date.now(), // Usar timestamp como ID temporal
            trabajador_id: null,
            cargo: '',
            trabajo_habitual: false,
            actividad: null,
        };
        setTrabajadores([...trabajadores, newTrabajador]);
    }

    const updateTrabajadores = (id, trabajador_id, cargo, trabajo_habitual, actividad) => {
        const index = trabajadores.findIndex((x) => x.id === id);
        if (index > -1) {
            trabajadores[index].trabajador_id = parseInt(trabajador_id);
            trabajadores[index].cargo = cargo;
            trabajadores[index].trabajo_habitual = trabajo_habitual;
            trabajadores[index].actividad = actividad;
            setTrabajadores([...trabajadores]);
        }
    };

    const removeTrabajador = (id) => {
        const index = trabajadores.findIndex((x) => x.id === id);
        if (index > -1) {
            trabajadores.splice(index, 1);
            setTrabajadores([...trabajadores]);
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

    if (!storageConfig || !realizador) {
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

    return (
        <>
            <Box sx={{flexGrow: 1}}>
                <AppBar position="fixed">
                    <Toolbar
                        variant="dense"
                        sx={{
                            backgroundColor: 'background.primary',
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
                            Nuevo Cuasi-accidente
                        </Typography>
                    </Toolbar>
                </AppBar>
                <Dialog
                    open={openDialog}
                    onClose={handleCloseDialog}
                    aria-labelledby="alert-dialog-title"
                    aria-describedby="alert-dialog-description"
                >
                    <DialogTitle
                        id="alert-dialog-title">{"¿Desea terminar el registro de cuasi-accidente?"}</DialogTitle>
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
                        backgroundColor: 'background.main',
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
                                    p: 2,
                                }}
                            >
                                <InputLabel id="id_donde_aplica">¿Dónde aplica?</InputLabel>
                                <Select
                                    name="donde_aplica"
                                    fullWidth
                                    value={dondeAplica}
                                    defaultValue={1}
                                    onChange={(e) => {
                                        setDondeAplica(e.target.value);
                                    }}
                                    sx={{
                                        mb: 2,
                                    }}
                                    variant="outlined">
                                    <MenuItem value={1}>Empresa</MenuItem>
                                    <MenuItem value={2}>Sucursal</MenuItem>
                                    <MenuItem value={3}>Faena</MenuItem>
                                </Select>
                                {dondeAplica === 2 && (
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
                                {dondeAplica === 3 && (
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
                                <InputLabel id="id_label_peligro">Peligro</InputLabel>
                                <Autocomplete
                                    name="peligro"
                                    fullWidth
                                    loadingText="Buscando peligros..."
                                    options={peligros}
                                    getOptionLabel={(option) => option.nombre}
                                    renderInput={(params) => (
                                        <TextField
                                            {...params}
                                            label="Seleccione un peligro"
                                            variant="outlined"
                                            required
                                        />
                                    )}
                                    onChange={(_, value) => {
                                        if (value) {
                                            setValue("peligro_id", value.id);
                                        }
                                    }}
                                    sx={{
                                        mb: 2,
                                    }}
                                />
                                <InputLabel id={"id_fecha_cuasiaccidente"}>Fecha y hora de ocurrencia</InputLabel>
                                <TextField
                                    type="datetime-local"
                                    name="fecha_cuasiaccidente"
                                    fullWidth
                                    InputLabelProps={{
                                        shrink: true,
                                    }}
                                    sx={{
                                        mb: 2,
                                    }}
                                    {...register("fecha_cuasiaccidente", {required: true})}
                                />
                                <InputLabel id={"id_descripcion"}>Descripción de lo ocurrido</InputLabel>
                                <TextField
                                    label="Descripción"
                                    multiline
                                    rows={4}
                                    fullWidth
                                    sx={{
                                        mb: 2,
                                    }}
                                    {...register("descripcion", {required: true})}
                                />
                                <InputLabel id={"id_probabilidad_ocurrencia"}>Probabilidad de ocurrencia</InputLabel>
                                <Select
                                    name="probabilidad_ocurrencia"
                                    required
                                    fullWidth
                                    defaultValue={''}
                                    sx={{
                                        mb: 2,
                                    }}
                                    {...register("probabilidad_ocurrencia_id", {required: true})}
                                >
                                    {criticidades.map((criticidad) => (
                                        <MenuItem key={criticidad.id}
                                                  value={criticidad.id}>{criticidad.nivel}</MenuItem>
                                    ))}
                                </Select>
                                <InputLabel id={"id_gravedad_potencial"}>Gravedad potencial</InputLabel>
                                <Select
                                    name="gravedad_potencial"
                                    required
                                    fullWidth
                                    defaultValue={''}
                                    sx={{
                                        mb: 2,
                                    }}
                                    {...register("gravedad_potencial_id", {required: true})}
                                >
                                    {criticidades.map((criticidad) => (
                                        <MenuItem key={criticidad.id}
                                                  value={criticidad.id}>{criticidad.nivel}</MenuItem>
                                    ))}
                                </Select>
                                <InputLabel id={"id_criticidad"}>Criticidad</InputLabel>
                                <Select
                                    name="criticidad"
                                    required
                                    fullWidth
                                    defaultValue={''}
                                    sx={{
                                        mb: 2,
                                    }}
                                    {...register("criticidad_id", {required: true})}
                                >
                                    {criticidades.map((criticidad) => (
                                        <MenuItem key={criticidad.id}
                                                  value={criticidad.id}>{criticidad.nivel}</MenuItem>
                                    ))}
                                </Select>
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
                                    }}
                                >
                                    Trabajadores involucrados ({trabajadores.length})
                                </Typography>
                            </Container>
                            <Container sx={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                my: 2
                            }}>
                                <Button
                                    size={"small"}
                                    variant={"contained"}
                                    alt={"Agregar trabajador"}
                                    startIcon={<AddCircleIcon/>}
                                    onClick={handleAddTrabajador}
                                    >Agregar trabajador</Button>
                            </Container>
                            <Divider/>
                            {trabajadores?.map((trabajador) => (
                                <CuasiAccidenteTrabajadorCard
                                    key={trabajador.id}
                                    id={trabajador.id}
                                    updateTrabajadores={updateTrabajadores}
                                    removeTrabajador={removeTrabajador}
                                />
                            ))}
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
                                    Elementos involucrados
                                </Typography>
                            </Container>
                            <Container
                                sx={{
                                    p: 2,
                                }}
                            >
                                <Alert severity="info" sx={{mb: 2}}>
                                    Seleccione los elementos involucrados. Si no se identificó ningún elemento, deje los
                                    campos en blanco.
                                </Alert>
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
    )
        ;
}
