import {useEffect, useState} from 'react';
import {Autocomplete, Button, Container, Divider, FormGroup, InputLabel, Switch, TextField} from '@mui/material';
import DeleteIcon from "@mui/icons-material/Delete";
import {getCargoFromStorage} from "../functions/functions";

export function CuasiAccidenteTrabajadorCard({id, updateTrabajadores, removeTrabajador}) {
    const [trabajadores, setTrabajador] = useState([]);
    const [cargos, setCargos] = useState([]);
    const [funciones, setFunciones] = useState([]);
    const [trabajadorForm, setTrabajadorForm] = useState(null);
    const [cargo, setCargo] = useState({});
    const [trabajadoHabitual, setTrabajoHabitual] = useState(false);
    const [actividad, setActividad] = useState(null);
    const [actividadTexto, setActividadTexto] = useState('');

    useEffect(() => {
        const storageTrabajadores = JSON.parse(localStorage.getItem('trabajador'));
        setTrabajador(storageTrabajadores);
        const storageCargos = JSON.parse(localStorage.getItem('cargo'));
        setCargos(storageCargos || []);
        const storageFunciones = JSON.parse(localStorage.getItem('funcion'));
        setFunciones(storageFunciones || []);
    }, []);

    useEffect(() => {
        updateTrabajadores(id, trabajadorForm, cargo.nombre, trabajadoHabitual, actividadTexto);
    }, [trabajadorForm, trabajadoHabitual, actividadTexto]);

    const handleTrabajador = (event, value) => {
        if (value) {
            setTrabajadorForm(value.id);
            const cargoEncontrado = getCargoFromStorage(value.cargo_id);
            if (cargoEncontrado) {
                setCargo(cargoEncontrado);
                setFunciones(cargoEncontrado.funciones);
            } else {
                setCargo({nombre: ''});
                setFunciones([]);
                setActividad('');
            }
        } else {
            setTrabajadorForm('');
            setCargo({nombre: ''});
            setActividad('');
        }
    };

    const handleTrabajoHabitual = (event) => {
        setTrabajoHabitual(!trabajadoHabitual);
        setActividad('');
        setActividadTexto('');
    }

    const handleActividad = (event) => {
        setActividadTexto(event.target.textContent);
    };

    return (
        <Container
            key={id}
            sx={{
                p: 2,
            }}
        >
            <InputLabel id="id_label_trabajador">Trabajador</InputLabel>
            <Autocomplete
                name="trabajador"
                fullWidth
                defaultValue={null}
                value={trabajadores.find((trabajador) => trabajador.id === trabajadorForm) || null}
                options={trabajadores}
                getOptionLabel={(option) => option.nombre}
                renderOption={(props, option) => (
                    <li {...props}
                        key={option.id}
                        style={{borderBottom: "1px solid #e0e0e0"}}>
                        {option.nombre}
                    </li>
                )}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label="Seleccione un trabajador"
                        variant="outlined"
                        required
                    />
                )}
                onChange={handleTrabajador}
                sx={{
                    mb: 2,
                }}
            />
            <InputLabel id="id_label_cargo">Cargo</InputLabel>
            <TextField
                name="cargo"
                fullWidth
                value={cargo.nombre}
                inputProps={{
                    readOnly: true,
                }}
                sx={{
                    mb: 2,
                }}
            ></TextField>
            <FormGroup
                sx={{
                    mb: 2,
                }}
            >
                <InputLabel id={"id_label_trabajo_habitual"}>¿Desempeñaba su trabajo habitual?</InputLabel>
                <Switch
                    name="trabajo_habitual"
                    checked={trabajadoHabitual}
                    onChange={handleTrabajoHabitual}
                    color="primary"
                    inputProps={{'aria-label': 'controlled'}}
                />
            </FormGroup>
            <InputLabel id="id_label_actividad">Actividad o función que realizaba</InputLabel>
            {trabajadoHabitual ? (
                <>
                    <Autocomplete
                        name="actividad"
                        fullWidth
                        loadingText="Buscando actividades según cargo..."
                        defaultValue={null}
                        options={funciones}
                        getOptionLabel={(option) => option.nombre}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Seleccione una función o actividad"
                                variant="outlined"
                                required
                            />
                        )}
                        onChange={handleActividad}
                        sx={{
                            mb: 2,
                        }}
                    />
                </>
            ) : (
                <TextField
                    name="actividad"
                    required
                    multiline
                    rows={2}
                    fullWidth
                    onChange={(e) => setActividadTexto(e.target.value)}
                    sx={{
                        mb: 2,
                    }}
                ></TextField>
            )}
            <Container sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                my: 2
            }}>
                <Button
                    size="large"
                    variant="contained"
                    alt="Eliminar trabajador"
                    startIcon={<DeleteIcon/>}
                    color="error"
                    onClick={() => removeTrabajador(id)}
                >Eliminar trabajador</Button>
            </Container>
            <Divider/>
        </Container>
    );
}
