import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native'
import { useState, useEffect, useCallback } from 'react'

//Extras
import { useFonts } from 'expo-font'
import { db } from '../../assets/extras/connections'
import { collection, getDocs, query } from 'firebase/firestore'
import FontAwesome6 from '@expo/vector-icons/FontAwesome6'

//Components
import Loader from '../components/loader'
import Snack from '../components/snack'
import CardAcdemy from '../components/cardacademy'

const NavAcademies = (props) => {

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

    const [ data, setData ] = useState([])
    const [ ref, setRef ] = useState("")

    const [ refreshing, setRefreshing ] = useState(false)
    const onRefresh = useCallback(() => {
        setRefreshing(true)
        setTimeout(() => {
            getData()
            setRefreshing(false)
        }, 1000)
    }, [])

    const onHandleAddAcademy = () => {
        props.navigation.navigate("addacademy")
    }

    const onHandleAddSede = () => {
        props.navigation.navigate("addsede")
    }

    const onHandleAcademy = (id) => {
        console.log(id)
    }

    const getData = async () => {
        await getDocs(query(collection(db, "Academias"))).then(r => {
            setLoading(false)
            if(r){
                if(r.docs.length > 0){
                    var aux = []
                    r.docs.map(v => {
                        var newObject = {
                            ...v.data(),
                            id: v.id
                        }
                        aux.push(newObject)
                    })
                    setData(aux)
                }
            } else {
                setTimeout(() => {
                    showMessage("Error de conexion", "error", 5000)
                }, 100)
            }
        }).catch(e => {
            console.log(e.code + " " + e.message)
            setLoading(false)
            setTimeout(() => {
                showMessage("Error de conexion", "error", 5000)
            }, 100)
        })
    }

    useEffect(() => {
        getData()
    }, [])

    if(!font || loading)
    return (
        <Loader />
    )

    if(font && !loading)
    return (
        <View>
            <Snack
                message={message}
                open={snack}
                status={status}
            />
            <Text style={{fontSize: 25, fontFamily: "Panton_BlackCaps", width: "100%", textAlign: "center", marginTop: 30}}>CENTROS</Text>

            <View style={{width: "100%", alignItems: "center", justifyContent: "center"}}>
                <TouchableOpacity style={{
                    width: 50,
                    height: 50,
                    borderRadius: 50,
                    marginTop: 30,
                    alignItems: "center",
                    justifyContent: "center"
                }} onPress={onHandleAddAcademy}>
                    <FontAwesome6 name="add" size={50} color="black" />
                </TouchableOpacity>
                <TouchableOpacity style={{
                    marginTop: 15,
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: "black"
                }} onPress={onHandleAddSede}>
                    <Text style={{fontFamily: "Panton_BlackCaps", fontSize: 14}}>+ AGREGAR SEDE</Text>
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{alignContent: "center", width: "100%", padding: 20}}
                refreshControl={
                    <RefreshControl
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    />
                }
            >
                {
                    data.length > 0 ?
                        data.map((value, i) => {
                            return (
                                <CardAcdemy
                                    key={value.id}
                                    data={value}
                                    func={onHandleAcademy}
                                    delay={i}
                                />
                            )
                        })
                    :
                    <View style={{alignItems: "center", justifyContent: "center", marginTop: 100}}>
                        <Text style={{
                            fontSize: 16,
                            fontFamily: "Panton_BlackCaps"
                        }}>No hay academias registradas</Text>
                    </View>
                }
            </ScrollView>
        </View>
    )
}

export default NavAcademies