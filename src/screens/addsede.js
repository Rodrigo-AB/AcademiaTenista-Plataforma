import { View, Text, StyleSheet } from 'react-native'
import { useState, useEffect } from 'react'
import { Button, Input, Select, CheckIcon, Switch } from 'native-base'

//Extras
import { useFonts } from 'expo-font'
import { db } from '../../assets/extras/connections'
import { addDoc, collection, getDocs } from 'firebase/firestore'

//Components
import Loader from '../components/loader'
import Snack from '../components/snack'

const AddSede = (props) => {

    const [font] = useFonts({
        Panton_BlackCaps: require('../../assets/fonts/Panton-BlackCaps.otf'),
    })
    const [ loading, setLoading ] = useState(true)

    const [ message, setMessage ] = useState("")
    const [ status, setStatus ] = useState("")
    const [ snack, setSnack ] = useState(false)
    const showMessage = (m, s, t=2000) => {
        setMessage(m)
        setStatus(s)

        setSnack(true)
        setTimeout(() => {
            setSnack(false)
        }, t)
    }

    const [ academias, setAcademias ] = useState([])
    const [ selectedAcademia, setSelectedAcademia ] = useState("")

    const [ data, setData ] = useState({
        nombre_sede: "",
        direccion_sede: "",
        telefono_sede: "",
        numero_canchas: "0",
        latitud: "",
        longitud: "",
        activa_clases_muestra: true,
        activa: true
    })

    const loadAcademias = async () => {
        await getDocs(collection(db, "Academias")).then(r => {
            if(r && r.docs.length > 0){
                var aux = []
                r.docs.map(v => {
                    aux.push({
                        id: v.id,
                        nombre: v.data().nombre_academia
                    })
                })
                setAcademias(aux)
                if(aux.length > 0) setSelectedAcademia(aux[0].id)
            }
            setLoading(false)
        }).catch(e => {
            console.log(e)
            setLoading(false)
            setTimeout(() => {
                showMessage("Error al cargar academias", "error", 5000)
            }, 100)
        })
    }

    useEffect(() => {
        loadAcademias()
    }, [])

    const validateForm = () => {
        if(!selectedAcademia){
            showMessage("Debes seleccionar una academia", "warning", 4000)
            return false
        }
        if(!data.nombre_sede || data.nombre_sede.trim() === ""){
            showMessage("Debes ingresar el nombre de la sede", "warning", 4000)
            return false
        }
        if(!data.direccion_sede || data.direccion_sede.trim() === ""){
            showMessage("Debes ingresar la direccion de la sede", "warning", 4000)
            return false
        }
        if(!data.telefono_sede || !data.telefono_sede.match(/^[0-9]{10}$/)){
            showMessage("Debes ingresar un telefono valido (10 digitos)", "warning", 4000)
            return false
        }
        return true
    }

    const addSede = async () => {
        const lat = parseFloat(data.latitud)
        const lng = parseFloat(data.longitud)
        const coordenadas = (!isNaN(lat) && !isNaN(lng)) ? { lat, lng } : null

        const sedeData = {
            nombre_sede: data.nombre_sede.trim(),
            direccion_sede: data.direccion_sede.trim(),
            telefono_sede: data.telefono_sede.trim(),
            activa_clases_muestra: data.activa_clases_muestra,
            activa: data.activa,
            es_default: false,
            numero_canchas: parseInt(data.numero_canchas) || 0,
            horarios_operacion: [],
            coordenadas: coordenadas,
            logo_url: "",
            creado_en: new Date()
        }

        await addDoc(collection(db, "Academias", selectedAcademia, "Sedes"), sedeData).then(r => {
            setLoading(false)
            setTimeout(() => {
                showMessage("Sede registrada exitosamente!", "success", 5000)
                setTimeout(() => {
                    props.navigation.pop()
                }, 3000)
            }, 100)
        }).catch(e => {
            console.log(e)
            setLoading(false)
            setTimeout(() => {
                showMessage("Error al registrar sede", "error", 5000)
            }, 100)
        })
    }

    const onHandleAddSede = () => {
        if(validateForm()){
            setLoading(true)
            addSede()
        }
    }

    if(!font || loading)
    return (
        <Loader />
    )

    if(font && !loading)
    return (
        <View style={styles.cont}>
            <Snack
                message={message}
                open={snack}
                status={status}
            />
            <Text style={{fontFamily: "Panton_BlackCaps", fontSize: 30}}>Registrar Sede</Text>

            <View style={styles.contForm}>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Academia: </Text>
                    <Select
                        selectedValue={selectedAcademia}
                        minWidth={200}
                        placeholder="Selecciona una academia"
                        _selectedItem={{
                            endIcon: <CheckIcon size="5" />
                        }}
                        onValueChange={v => setSelectedAcademia(v)}
                    >
                        {academias.map(a => (
                            <Select.Item key={a.id} label={a.nombre + " (" + a.id + ")"} value={a.id} />
                        ))}
                    </Select>
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Nombre de la sede: </Text>
                    <Input style={styles.input} maxLength={50} value={data.nombre_sede} onChangeText={v => { setData({...data, nombre_sede: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Direccion de la sede: </Text>
                    <Input style={styles.input} maxLength={200} value={data.direccion_sede} onChangeText={v => { setData({...data, direccion_sede: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Telefono de la sede: </Text>
                    <Input style={styles.input} keyboardType={"phone-pad"} maxLength={10} value={data.telefono_sede} onChangeText={v => { setData({...data, telefono_sede: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Numero de canchas: </Text>
                    <Input style={styles.input} keyboardType={"numeric"} maxLength={3} width={100} value={data.numero_canchas} onChangeText={v => { setData({...data, numero_canchas: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Latitud (opcional): </Text>
                    <Input style={styles.input} keyboardType={"numeric"} placeholder="Ej: 20.67194" value={data.latitud} onChangeText={v => { setData({...data, latitud: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Longitud (opcional): </Text>
                    <Input style={styles.input} keyboardType={"numeric"} placeholder="Ej: -103.33813" value={data.longitud} onChangeText={v => { setData({...data, longitud: v}) }} />
                </View>
                <View style={[styles.contInput, {flexDirection: "row", gap: 15}]}>
                    <Text style={styles.subtitle}>Activa clases muestra: </Text>
                    <Switch isChecked={data.activa_clases_muestra} onToggle={() => setData({...data, activa_clases_muestra: !data.activa_clases_muestra})} />
                </View>
                <View style={[styles.contInput, {flexDirection: "row", gap: 15}]}>
                    <Text style={styles.subtitle}>Sede activa: </Text>
                    <Switch isChecked={data.activa} onToggle={() => setData({...data, activa: !data.activa})} />
                </View>

                <View style={{width: "100%", alignItems: "center", justifyContent: "center", marginTop: 30 }}>
                    <Button width={200} height={50} bg={"black"} onPress={onHandleAddSede} >
                        <Text style={{color: "white", fontSize: 16, fontWeight: "bold"}}>AGREGAR SEDE</Text>
                    </Button>
                </View>
            </View>

        </View>
    )
}

const styles = StyleSheet.create({
    cont: {
        padding: 20,
        alignItems: "center",
        justifyContent: "center"
    },
    contForm: {
        width: "90%",
        marginTop: 20
    },
    contInput: {
        marginTop: 10,
        marginBottom: 5,
        alignItems: "center",
        justifyContent: "center"
    },
    subtitle: {
        fontSize: 16,
        fontWeight: "bold",
        width: "100%",
        textAlign: "left",
        marginBottom: 5
    },
    input: {
        fontSize: 18,
        textAlign: "center",
        paddingLeft: 10,
        paddingRight: 10
    }
})

export default AddSede
