import { View, StyleSheet, Image } from 'react-native'

const Loader = () => {
    return (
        <View style={styles.cont}>
            <Image
                source={require("../../assets/auxicondos.png")}
                style={{
                    width: 200,
                    height: 200
                }}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    cont: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "white",
    }
})

export default Loader