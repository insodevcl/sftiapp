import {useEffect, useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {
    Alert,
    AppBar,
    Box,
    Button,
    Checkbox,
    Divider,
    Drawer,
    FormControlLabel,
    FormGroup,
    IconButton,
    InputAdornment,
    Paper,
    Skeleton,
    TextField,
    Toolbar,
    Typography,
    useMediaQuery,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import SpeakerNotesOffIcon from '@mui/icons-material/SpeakerNotesOff';
import {AuditoriaDisponibleCard} from '../components/AuditoriaDisponibleCard';
import {getConfigFromStorage} from "../functions/functions";

const TIPO_ESPECIFICA_ID = 2;
const BUSCADOR_ANCHO = 320;

export function ListAuditoriaDisponiblePage() {
    const [evaluaciones, setEvaluaciones] = useState(undefined);
    const [isBuscadorOpen, setIsBuscadorOpen] = useState(false);
    const [nombreBusqueda, setNombreBusqueda] = useState('');
    const [tiposSeleccionados, setTiposSeleccionados] = useState([]);
    const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState([]);
    const [tipos, setTipos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const navigate = useNavigate();
    const storageConfig = getConfigFromStorage();
    const esPantallaGrande = useMediaQuery('(min-width:900px)');

    useEffect(() => {
        document.title = 'Auditorias disponibles';
        window.scrollTo(0, 0);
        if (!storageConfig.userToken) return navigate('/config');
        if (!storageConfig.empresaID) return navigate('/empresa');
        setTimeout(() => {
            searchEvaluaciones();
        }, 200);
    }, []);

    const searchEvaluaciones = () => {
        const filteredEvaluaciones = JSON.parse(localStorage.getItem('evaluacion')) || [];
        setTipos(JSON.parse(localStorage.getItem('evaluacion_tipo')) || []);
        setCategorias(JSON.parse(localStorage.getItem('evaluacion_especifica_categoria')) || []);
        setEvaluaciones(filteredEvaluaciones);
    };

    const esTipoEspecificaVisible = useMemo(() => {
        if (tiposSeleccionados.length === 0) return true;
        return tiposSeleccionados.includes(TIPO_ESPECIFICA_ID);
    }, [tiposSeleccionados]);

    const toggleTipo = (id) => {
        setTiposSeleccionados((seleccionados) => {
            const nuevos = seleccionados.includes(id)
                ? seleccionados.filter((x) => x !== id)
                : [...seleccionados, id];
            // La categoria solo aplica a las evaluaciones de tipo especifica:
            // si deja de estar seleccionado, se limpian las categorias marcadas.
            if (!nuevos.includes(TIPO_ESPECIFICA_ID)) {
                setCategoriasSeleccionadas([]);
            }
            return nuevos;
        });
    };

    const toggleCategoria = (id) => {
        setCategoriasSeleccionadas((seleccionadas) => (
            seleccionadas.includes(id)
                ? seleccionadas.filter((x) => x !== id)
                : [...seleccionadas, id]
        ));
    };

    const limpiarFiltros = () => {
        setNombreBusqueda('');
        setTiposSeleccionados([]);
        setCategoriasSeleccionadas([]);
    };

    const evaluacionesFiltradas = useMemo(() => {
        if (!evaluaciones) return undefined;
        const nombre = nombreBusqueda.trim().toLowerCase();
        return evaluaciones.filter((evaluacion) => {
            if (nombre && !evaluacion.nombre?.toLowerCase().includes(nombre)) return false;
            if (tiposSeleccionados.length > 0 && !tiposSeleccionados.includes(evaluacion.tipo_id)) return false;
            if (
                categoriasSeleccionadas.length > 0 &&
                !categoriasSeleccionadas.includes(evaluacion.categoria_id)
            ) return false;
            return true;
        });
    }, [evaluaciones, nombreBusqueda, tiposSeleccionados, categoriasSeleccionadas]);

    const hayFiltrosActivos = (
        nombreBusqueda.trim() !== '' ||
        tiposSeleccionados.length > 0 ||
        categoriasSeleccionadas.length > 0
    );

    return (
        <Box sx={{flexGrow: 1, display: 'flex'}}>
            <AppBar
                position="fixed"
                sx={{
                    // El buscador se abre como modal sobre la pagina, por lo que
                    // la barra debe quedar por encima del overlay del drawer.
                    zIndex: (theme) => theme.zIndex.drawer + 1,
                }}
            >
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
                        Auditorias disponibles
                    </Typography>
                    <IconButton
                        edge="end"
                        size="large"
                        color="inherit"
                        aria-label="buscar"
                        onClick={() => setIsBuscadorOpen(true)}
                    >
                        <SearchIcon/>
                    </IconButton>
                </Toolbar>
            </AppBar>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    flexGrow: 1,
                    minWidth: 0,
                    pt: 8,
                    px: 1,
                    pb: 2,
                    // Cuando el buscador esta abierto se reserva el espacio del
                    // drawer lateral para que el listado no quede debajo.
                    pr: isBuscadorOpen && esPantallaGrande ? `${BUSCADOR_ANCHO + 8}px` : 1,
                    backgroundColor: 'background.primary',
                    transition: 'padding 0.2s',
                }}
            >
                {!evaluacionesFiltradas ? (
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
                    evaluacionesFiltradas.length === 0 ? (
                        <Paper
                            elevation={3}
                            sx={{
                                width: '85dvw',
                                p: 2,
                                textAlign: 'center',
                            }}
                        >
                            <SpeakerNotesOffIcon sx={{fontSize: 64}}/>
                            <Typography variant="h6" sx={{color: 'black'}}>
                                {hayFiltrosActivos
                                    ? 'No se encontraron auditorias que coincidan con la busqueda.'
                                    : 'No se encontraron auditorias disponibles.'}
                            </Typography>
                        </Paper>
                    ) : (
                        evaluacionesFiltradas.map((auditoria) => (
                            <AuditoriaDisponibleCard
                                key={auditoria.id}
                                auditoria={auditoria}
                            />
                        ))
                    )
                )}
            </Box>
            <Drawer
                anchor="right"
                variant="temporary"
                open={isBuscadorOpen}
                onClose={() => setIsBuscadorOpen(false)}
                ModalProps={{
                    keepMounted: true,
                }}
                PaperProps={{
                    sx: {
                        width: BUSCADOR_ANCHO,
                        boxSizing: 'border-box',
                    },
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        height: '100%',
                    }}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            px: 2,
                            py: 1.5,
                            backgroundColor: 'primary.main',
                            color: 'white',
                        }}
                    >
                        <FilterListIcon sx={{mr: 1}}/>
                        <Typography variant="h6" component="div" sx={{flexGrow: 1}}>
                            Buscar
                        </Typography>
                        <IconButton
                            size="small"
                            color="inherit"
                            aria-label="cerrar buscador"
                            onClick={() => setIsBuscadorOpen(false)}
                        >
                            <CloseIcon/>
                        </IconButton>
                    </Box>
                    <Divider/>
                    <Box
                        sx={{
                            flexGrow: 1,
                            overflowY: 'auto',
                            px: 2,
                            py: 2,
                        }}
                    >
                        <TextField
                            label="Nombre"
                            fullWidth
                            size="small"
                            value={nombreBusqueda}
                            onChange={(e) => setNombreBusqueda(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small"/>
                                    </InputAdornment>
                                ),
                                endAdornment: nombreBusqueda ? (
                                    <InputAdornment position="end">
                                        <IconButton
                                            size="small"
                                            aria-label="limpiar nombre"
                                            onClick={() => setNombreBusqueda('')}
                                        >
                                            <CloseIcon fontSize="small"/>
                                        </IconButton>
                                    </InputAdornment>
                                ) : null,
                            }}
                            sx={{mb: 2}}
                        />
                        <Typography variant="subtitle2" component="h2" sx={{mb: 1}}>
                            Tipo
                        </Typography>
                        {tipos.length === 0 ? (
                            <Alert severity="info" sx={{mb: 2}}>
                                No se pudieron cargar los tipos de auditoria.
                            </Alert>
                        ) : (
                            <FormGroup sx={{mb: 2}}>
                                {tipos.map((tipo) => (
                                    <FormControlLabel
                                        key={tipo.id}
                                        control={
                                            <Checkbox
                                                checked={tiposSeleccionados.includes(tipo.id)}
                                                onChange={() => toggleTipo(tipo.id)}
                                                size="small"
                                            />
                                        }
                                        label={tipo.nombre}
                                    />
                                ))}
                            </FormGroup>
                        )}
                        <Divider sx={{my: 2}}/>
                        <Typography variant="subtitle2" component="h2" sx={{mb: 1}}>
                            Categoria
                        </Typography>
                        {!esTipoEspecificaVisible ? (
                            <Alert severity="info" sx={{mb: 2}}>
                                La categoria solo aplica a las auditorias de tipo especifica.
                            </Alert>
                        ) : (
                            categorias.length === 0 && (
                                <Alert severity="info" sx={{mb: 2}}>
                                    No se pudieron cargar las categorias de auditoria.
                                </Alert>
                            )
                        )}
                        <FormGroup>
                            {categorias.map((categoria) => (
                                <FormControlLabel
                                    key={categoria.id}
                                    control={
                                        <Checkbox
                                            checked={categoriasSeleccionadas.includes(categoria.id)}
                                            onChange={() => toggleCategoria(categoria.id)}
                                            size="small"
                                            disabled={!esTipoEspecificaVisible}
                                        />
                                    }
                                    label={categoria.nombre}
                                />
                            ))}
                        </FormGroup>
                    </Box>
                    <Divider/>
                    <Box
                        sx={{
                            display: 'flex',
                            gap: 1,
                            px: 2,
                            py: 1.5,
                        }}
                    >
                        <Button
                            size="small"
                            variant="outlined"
                            fullWidth
                            disabled={!hayFiltrosActivos}
                            onClick={limpiarFiltros}
                        >
                            Limpiar
                        </Button>
                        <Button
                            size="small"
                            variant="contained"
                            fullWidth
                            onClick={() => setIsBuscadorOpen(false)}
                        >
                            Cerrar
                        </Button>
                    </Box>
                </Box>
            </Drawer>
        </Box>
    );
}
