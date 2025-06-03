import { useEffect } from 'react'
import { View, Image } from 'react-native'

//Extras
import { main } from '../../assets/extras/colors'

const Splash = (props) => {

    useEffect(() => {
        setTimeout(() => {
            props.navigation.replace("main")
        }, 2000)
    }, [])

    return (
        <View style={{ flex: 1, backgroundColor: main, alignItems: "center", justifyContent: "center" }}>
            <Image
                source={require("../../assets/auxicon.png")}
                style={{
                    width: 200,
                    height: 200
                }}
            />
        </View>
    )
}

export default Splash