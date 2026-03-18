import { View, Text, StyleSheet } from 'react-native'
import { useState } from 'react'
import { Button, Input } from 'native-base'

//Extras
import { useFonts } from 'expo-font'
import { db, auth } from '../../assets/extras/connections'
import { addDoc, collection, doc, setDoc } from 'firebase/firestore'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { generateKey } from '../../assets/extras/validator'

//Components
import Loader from '../components/loader'
import Snack from '../components/snack'

const AddAcademy = (props) => {

    const [font] = useFonts({
        Panton_BlackCaps: require('../../assets/fonts/Panton-BlackCaps.otf'),
    })
    const [ loading, setLoading ] = useState(false)
    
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

    const [ data, setData ] = useState({
        nombre_academia: null,
        administrador: null,
        clave: generateKey(),
        numero_academia: null,
        direccion_academia: "",
        latitud_sede: "",
        longitud_sede: ""
    })

    const validateForm = (data) => {
        if(data.nombre_academia && data.administrador && data.clave && data.numero_academia){
            if(data.administrador.match(/[a-zA-Z0-9]+@[a-zA-Z0-9]+\.[a-zA-Z0-9]+/g)){
                if(data.direccion_academia){
                    if(data.numero_academia.match(/^[0-9]{10}$/g)){
                        if(data.clave.length == 6){
                            return true
                        } else {
                            showMessage("Debes ingresar una clave alfanumerica de 6 digitos.", "warning", 4000)
                        }
                    } else {
                        showMessage("Debes ingresar un numero de celular valido", "warning", 4000)
                    }
                } else {
                    showMessage("Debes ingresar la direccion del centro", "warning", 4000)
                }
            } else {
                showMessage("Debes ingresar un correo valido", "warning", 4000)
            }
        } else {
            showMessage("Debes completar todos los campos", "warning", 4000)
        }
        return false
    }

    const addData = async () => {
        await createUserWithEmailAndPassword(auth, data.administrador, data.clave).then(async r => {
            await setDoc(doc(db, "Academias", data.administrador), data).then(async r2 => {

                const suscripcionesRef = collection(db, "Academias", data.administrador, "Suscripciones")

                await addDoc(suscripcionesRef, {
                   nombre_suscripcion: "Inscripcion",
                   fecha_pago: -1,
                   dia_pago: 10 
                })
                await addDoc(suscripcionesRef, {
                   nombre_suscripcion: "Mensualidad",
                   fecha_pago: -2,
                   dia_pago: 10
                })

                // Crear sede default automaticamente
                const lat = parseFloat(data.latitud_sede)
                const lng = parseFloat(data.longitud_sede)
                const coordenadas = (!isNaN(lat) && !isNaN(lng)) ? { lat, lng } : null

                const sedesRef = collection(db, "Academias", data.administrador, "Sedes")
                await addDoc(sedesRef, {
                    nombre_sede: data.nombre_academia,
                    direccion_sede: data.direccion_academia,
                    telefono_sede: data.numero_academia,
                    activa_clases_muestra: true,
                    activa: true,
                    es_default: true,
                    numero_canchas: 0,
                    horarios_operacion: [],
                    coordenadas: coordenadas,
                    logo_url: "",
                    creado_en: new Date()
                })

                setLoading(false)
                setTimeout(() => {
                    showMessage("Academia registrada!!", "success", 5000)
                    setTimeout(() => {
                        props.navigation.pop()
                    }, 5000)
                }, 100)

            }).catch(e => {
                console.log(e)
                setLoading(false)
                setTimeout(() => {
                    showMessage("Error de conexion", "error", 5000)
                }, 100)
            })
        }).catch(e => {
            console.log(e.code + " " + e.message)
            setLoading(false)
            if(e.code == "auth/email-already-in-use"){
                setTimeout(() => {
                    showMessage("El correo ya esta en uso", "warning", 3000)
                }, 100)
            } else {
                setTimeout(() => {
                    showMessage("Error de conexion", "error", 5000)
                }, 100)
            }
        })

    }

    const onHandleAddAcademy = () => {
        //Primero tenemos que validar que todos los campos esten escrito de manera correcta
        if(validateForm(data)){
            //Ahora si, subimos los datos de la academia en la base de datos
            setLoading(true)
            addData()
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
            <Text style={{fontFamily: "Panton_BlackCaps", fontSize: 30}}>Registrar Academia</Text>

            <View style={styles.contForm}>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Nombre de la academia: </Text>
                    <Input style={styles.input} maxLength={30} value={data.nombre_academia} onChangeText={v => { setData({...data, nombre_academia: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Correo electronico: </Text>
                    <Input style={styles.input} maxLength={30} value={data.administrador} onChangeText={v => { setData({...data, administrador: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Numero de telefono: </Text>
                    <Input style={styles.input} keyboardType={"phone-pad"} maxLength={10} value={data.numero_academia} onChangeText={v => { setData({...data, numero_academia: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Direccion del centro:</Text>
                    <Input style={styles.input} maxLength={200} value={data.direccion_academia} onChangeText={v => { setData({...data, direccion_academia: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Latitud sede (opcional): </Text>
                    <Input style={styles.input} keyboardType={"numeric"} placeholder="Ej: 20.67194" value={data.latitud_sede} onChangeText={v => { setData({...data, latitud_sede: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Longitud sede (opcional): </Text>
                    <Input style={styles.input} keyboardType={"numeric"} placeholder="Ej: -103.33813" value={data.longitud_sede} onChangeText={v => { setData({...data, longitud_sede: v}) }} />
                </View>
                <View style={styles.contInput}>
                    <Text style={styles.subtitle}>Clave de seguridad: </Text>
                    <Input style={styles.input} editable={false} maxLength={6} width={200} value={data.clave} onChangeText={v => { setData({...data, clave: v}) }} />
                </View>

                <View style={{width: "100%", alignItems: "center", justifyContent: "center", marginTop: 30 }}>
                    <Button width={200} height={50} bg={"black"} onPress={onHandleAddAcademy} >
                        <Text style={{color: "white", fontSize: 16, fontWeight: "bold"}}>AGREGAR</Text>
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

export default AddAcademy