import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'

//Extras
import { main } from '../../assets/extras/colors'
/**
 * 
 * from={{
                opacity: 0,
                transform: [{
                    translateX: 100
                }]
            }}
            animate={{
                opacity: 1,
                transform: [{
                    translateX: 0
                }]
            }}
            delay={delay * 100}
 * 
 */

const CardAcdemy = ({data, delay, func}) => {
    return (
        <View style={{flex: 1}}>
            <TouchableOpacity style={styles.cont} onPress={() => func(data.id)}>
                <Text style={{
                    fontSize: 20,
                    fontWeight: "bold"
                }}>{data.nombre_academia}</Text>
            </TouchableOpacity>
        </View>
    )
}
/**
 * 
 */

const styles = StyleSheet.create({
    cont: {
        width: "100%",
        height: 100,
        borderRadius: 10,
        borderColor: main,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 10,
        marginBottom: 5
    }
})

export default CardAcdemy