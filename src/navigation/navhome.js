import { View, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Octicons from '@expo/vector-icons/Octicons'
import { Button } from 'native-base'
import { useFonts } from 'expo-font'
import Loader from '../components/loader'

const NavHome = (props) => {

    const [font] = useFonts({
        Panton_BlackCaps: require('../../assets/fonts/Panton-BlackCaps.otf'),
    })

    if(!font)
    return (
        <Loader />
    )

    if(font)
    return (
        <SafeAreaView style={{
            padding: 20,
            display: "flex",
            alignItems: "center",
            flex: 1,
            backgroundColor: "white"
        }}>
            <Text style={{fontSize: 25, fontFamily: "Panton_BlackCaps", width: "100%", textAlign: "center", marginTop: 30, marginBottom: 30}}>INICIO</Text>

            <Button width={"70%"} bg={"white"} padding={0} onPress={() => {
                props.navigation.navigate("clasesmuestra")
            }}>
                <View style={{
                    width: "100%",
                    padding: 25,
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 20,
                    borderWidth: 2,
                    borderRadius: 10
                }}>
                    <Octicons name="stack" size={30} color="black" />
                    <Text style={{
                        fontWeight: "bold"
                    }}>CLASES MUESTRA</Text>
                </View>
            </Button>
        </SafeAreaView>
    )
}

export default NavHome