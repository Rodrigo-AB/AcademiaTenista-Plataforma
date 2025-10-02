import { useEffect, useState } from 'react'
import { Button, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CheckIcon, FlatList, Select } from 'native-base'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

//Components
import Loader from '../components/loader'
import Confirm from '../components/confirm'

//Extras
import { collection, deleteDoc, doc, getDocs, orderBy, query } from 'firebase/firestore'
import { db } from '../../assets/extras/connections'
import { compareDates, getAge, getCurrentDate } from '../../assets/extras/validator'
import { useFonts } from 'expo-font'

const ClasesMuestra = (props) => {

    const [font] = useFonts({
        Panton_BlackCaps: require('../../assets/fonts/Panton-BlackCaps.otf'),
    })

    const [variables, setVariables] = useState({
        clases_muestra: [],
        clases: [],
        academias: [],
        loading: true,
        confirm: false,
        selectedPlayer: null,
        playerPosition: null,
        selectedValue: 0,
        newsletter: []
    })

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

    const ordenarPorFechaDescendente = (clases) => {
        return clases.sort((a, b) => {
            const fechaA = new Date(a.fecha_clase);
            const fechaB = new Date(b.fecha_clase);

            return fechaB - fechaA
        })
    }

    const getFecha = (fechaStr) => {
        const diasSemana = [
            "Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"
        ]
        const meses = [
            "enero", "febrero", "marzo", "abril", "mayo", "junio",
            "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
        ]

        // Asegura que la fecha tenga el formato yyyy-mm-dd con ceros
        const [anio, mes, dia] = fechaStr.split('-').map(n => parseInt(n, 10))
        const fecha = new Date(anio, mes - 1, dia) // Date(mesIndexadoDesdeCero)

        const diaSemana = diasSemana[fecha.getDay()]
        const mesNombre = meses[fecha.getMonth()]
        const mesCapitalizado = mesNombre.charAt(0).toUpperCase() + mesNombre.slice(1)

        return `${diaSemana} ${fecha.getDate()} de ${mesCapitalizado} del ${fecha.getFullYear()}`
    }

    //Funcion que elimina al jugador
    const deletePlayer = async () => {
        setVariables(prev => ({
            ...prev,
            confirm: false
        }))

        setTimeout(async () => {
            await deleteDoc(doc(db, "ClaseMuestra", variables.selectedPlayer.correo)).then(r => {
                variables.clases.splice(variables.playerPosition, 1)

                setVariables(prev => ({
                    ...prev,
                    selectedPlayer: null,
                    playerPosition: null
                }))

                setTimeout(() => {
                    showMessage("Jugador eliminado correctamente", "success", 2500)
                }, 50)

            }).catch(e => {
                console.log(e)
                setVariables(prev => ({
                    ...prev,
                    loading: false,
                    selectedPlayer: null,
                    playerPosition: null
                }))
                setTimeout(() => {
                    showMessage("Error al eliminanr jugador", "error", 2500)
                }, 50)
            })
        }, 50)
    }

    const gettingNewsLetter = async (academias, aux, auxDos) => {
        await getDocs(collection(db, "ClaseMuestra"), orderBy("nombre")).then(r => {
            let news = []

            r.docs.map(v => {
                news.push({
                    ...v.data(),
                    id: v.id
                })
            })

            setVariables(prev => ({
                ...prev,
                clases: auxDos,
                clases_muestra: ordenarPorFechaDescendente(aux),
                academias: academias,
                newsletter: news,
                loading: false
            }))
        }).catch(e => {
            console.log(e)
            setVariables(prev => ({
                ...prev,
                loading: false
            }))

            showMessage("Error al obtener el newsletter", "error")
        })
    }

    //Funcionn que obtiene todas las clases muestra
    const obtenerClasesMuestra = async (academias) => {
        await getDocs(query(collection(db, "ClaseMuestra"))).then(r => {
            var aux = [], auxDos = []
            r.docs.map(v => {
                if(v.data().academia !== undefined){
                    aux.push(v.data())
                } else {
                    auxDos.push(v.data())
                }
            })

            gettingNewsLetter(academias, aux, auxDos)
            
        }).catch(e => {
            console.log(e)
            setVariables(prev => ({
                ...prev,
                loading: false
            }))
            setTimeout(() => {
                showMessage("Error de conenxion", "error", 2500)
            }, 50)
        })
    }

    //Funcion que obtiene las academias
    const getAcademies = async () => {
        await getDocs(query(collection(db, "Academias"))).then(async r => {
            var aux = []
            r.docs.map(v => {
                aux.push({
                    nombre_academia: v.data().nombre_academia,
                    id: v.id
                })
            })

            await obtenerClasesMuestra(aux)
        }).catch(e => {
            console.log(e)
            setVariables(prev => ({
                ...prev,
                loading: false
            }))
            setTimeout(() => {
                showMessage("Error de conenxion", "error", 2500)
            }, 50)
        })
    }

    useEffect(() => {
        getAcademies()
    }, [])

    if(variables.loading || !font)
    return (
        <Loader />
    )

    if(!variables.loading && font)
    return (
        <SafeAreaView
            style={{
                padding: 20,
                display: 'flex',
                alignItems: 'center',
                flex: 1,
            }}
        >

            <Confirm
                btnCancel={"Cancelar"}
                btnConfirm={"Borrar"}
                color={"#000000"}
                func={deletePlayer}
                message={"Se borrara la informacion de este jugador permanentemente"}
                variables={variables}
                setVariables={setVariables}
                title={"ELIMINAR CLASE MUESTRA"}
            />

            <Text
                style={{
                fontSize: 25,
                fontFamily: 'Panton_BlackCaps',
                width: '100%',
                textAlign: 'center',
                marginTop: 30,
                marginBottom: 30,
                }}
            >
                CLASES MUESTRA
            </Text>

            <Select minWidth="200" _selectedItem={{
                bg: "teal.600",
                borderRadius: 10,
                endIcon: <CheckIcon size={2} />
            }} mt="1" fontSize={18} fontWeight={"extrabold"} width={300} borderRadius={15} height={12} mb={5}
            borderColor={"black"}
            onValueChange={e => {

                setVariables(prev => ({
                    ...prev,
                    selectedValue: e
                }))

            }} selectedValue={variables.selectedValue}>

                <Select.Item label={
                    variables.selectedValue === 0 ?
                        "No finalizadas (" + (variables.clases.length.toString()) + ")"
                    : "No finalizadas"
                } value={0} />
                {
                    variables.academias.map(v => {
                        return (
                            <Select.Item
                                label={
                                    variables.selectedValue != 0 && variables.selectedValue === v.id ?
                                        v.nombre_academia + " (" + (variables.clases_muestra.filter(v => v.academia === variables.selectedValue).length.toString()) + ")"
                                    : v.nombre_academia
                                }
                                value={v.id}
                            />
                        )
                    })
                }
                <Select.Item 
                    label={
                        variables.selectedValue == "newsletter" ?
                            'Newsletter (' + variables.newsletter.length + ")"
                        :
                            'Newsletter'
                    }
                    value={"newsletter"}
                />

            </Select>

            <FlatList
                style={{
                    width: "100%"
                }}
                data={
                    variables.selectedValue == 0 ?
                        variables.clases
                    :
                        variables.selectedValue == "newsletter" ?
                            variables.newsletter
                        :
                            variables.clases_muestra.filter(v => v.academia === variables.selectedValue)
                }
                renderItem={(item) => {
                    console.log(item)
                    return (
                        variables.selectedValue === 0 ?
                            <View style={{
                                width: "100%",
                                borderWidth: 2,
                                borderRadius: 10,
                                padding: 10,
                                marginBottom: 10,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                position: "relative"
                            }}>

                                <View style={{
                                    position: "absolute",
                                    top: 5,
                                    right: 5
                                }}>
                                    <MaterialCommunityIcons name="close-box-outline" size={24} color="black" onPress={() => {
                                        setVariables(prev => ({
                                            ...prev,
                                            confirm: true,
                                            selectedPlayer: item.item,
                                            playerPosition: item.index
                                        }))
                                    }} />
                                </View>
                                
                                <Text style={{
                                    fontWeight: "bold",
                                    fontSize: 12
                                }}>{item.item.nombre}</Text>
                                <Text style={{
                                    fontSize: 12
                                }}>{item.item.edad.toString().split("-").length > 1 ? getAge(item.item.edad.toString()) : item.item.edad} años</Text>

                                <View style={{
                                    width: "80%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    borderWidth: 1,
                                    borderRadius: 5,
                                    padding: 5,
                                    marginTop: 10,
                                    gap: 5
                                }}>
                                    <Text>{item.item.telefono ? item.item.telefono : "No hay telefono registrado"}</Text>
                                    <Text>{item.item.correo ? item.item.correo : "No hay telefono registrado"}</Text>
                                </View>

                                <Text style={{
                                    fontWeight: "bold",
                                    width: "100%",
                                    marginTop: 20
                                }}>{item.item.nivel}</Text>
                            </View>
                        :
                            variables.selectedValue == "newsletter" ?
                                <View style={{
                                    width: "100%",
                                    borderWidth: 2,
                                    borderRadius: 10,
                                    padding: 10,
                                    marginBottom: 10,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}>
                                    <Text style={{
                                        fontWeight: "bold",
                                        fontSize: 12
                                    }}>{item.item.nombre}</Text>
                                    <Text style={{
                                        fontSize: 12
                                    }}>{item.item.edad.toString().split("-").length > 1 ? getAge(item.item.edad.toString()) : item.item.edad} años</Text>

                                    <View style={{
                                        width: "80%",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderWidth: 1,
                                        borderRadius: 5,
                                        padding: 5,
                                        marginTop: 10,
                                        gap: 5
                                    }}>
                                        <Text>{item.item.telefono ? item.item.telefono : "No hay telefono registrado"}</Text>
                                        <Text>{item.item.correo ? item.item.correo : "No hay telefono registrado"}</Text>
                                    </View>

                                </View>
                            :
                                <View style={{
                                    width: "100%",
                                    borderWidth: 2,
                                    borderRadius: 10,
                                    padding: 10,
                                    marginBottom: 10,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center"
                                }}>
                                    <Text style={{
                                        fontWeight: "bold",
                                        fontSize: 12
                                    }}>{item.item.nombre}</Text>
                                    <Text style={{
                                        fontSize: 12
                                    }}>{item.item.edad.toString().split("-").length > 1 ? getAge(item.item.edad.toString()) : item.item.edad} años</Text>

                                    <View style={{
                                        width: "80%",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderWidth: 1,
                                        borderRadius: 5,
                                        padding: 5,
                                        marginTop: 10,
                                        gap: 5
                                    }}>
                                        <Text>{item.item.telefono ? item.item.telefono : "No hay telefono registrado"}</Text>
                                        <Text>{item.item.correo ? item.item.correo : "No hay telefono registrado"}</Text>
                                    </View>

                                    <Text style={{
                                        fontWeight: "bold",
                                        width: "100%",
                                        marginTop: 20
                                    }}>{item.item.nombre_profesor}</Text>
                                    <Text style={{
                                        fontWeight: "bold",
                                        width: "100%"
                                    }}>{item.item.nivel}</Text>
                                    <Text style={{
                                        width: "100%",
                                    }}>{item.item.nombre_clase}</Text>

                                    <View style={{
                                        width: "100%",
                                        marginTop: 20,
                                        display: "flex",
                                        alignItems: "center",
                                        flexDirection: "row"
                                    }}>
                                        <Text style={{
                                            fontWeight: "bold"
                                        }}>Estatus: </Text>
                                        <Text>{
                                            item.item.checked != undefined ?
                                                item.item.checked === false ?
                                                    compareDates(getCurrentDate(), item.item.fecha_clase) === 2 ?
                                                        "El profesor no marco asistencia"
                                                    :
                                                        "En proceso"
                                                :
                                                    item.item.asistio === false ?
                                                        "No asistio"
                                                    :
                                                        "Asistio"
                                            :
                                                null
                                        }</Text>
                                    </View>

                                    <Text style={{
                                        width: "100%",
                                        marginTop: 10,
                                        textAlign: "right"
                                    }}>{getFecha(item.item.fecha_clase)}</Text>

                                </View>
                    )
                }}
            />

        </SafeAreaView>
    )
}

export default ClasesMuestra
