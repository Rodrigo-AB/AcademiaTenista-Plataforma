import { StatusBar } from "expo-status-bar"
import { NavigationContainer } from "@react-navigation/native"
import { enableScreens } from "react-native-screens"
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { NativeBaseProvider } from 'native-base'

enableScreens()
const Stack = createNativeStackNavigator()

//Components
import Splash from "./src/navigation/splash"
import Main from "./src/navigation/main"
import AddAcademy from "./src/screens/addacademy"
import AddSede from "./src/screens/addsede"
import ClasesMuestra from "./src/screens/clasesmuestra"

export default function App(){
  return (
    <NavigationContainer>
      <NativeBaseProvider>
        <StatusBar hidden />
          <Stack.Navigator>
            <Stack.Screen name="splash" component={Splash} options={{headerShown: false}} />
            <Stack.Screen name="main" component={Main} options={{headerShown: false}} />
            <Stack.Screen name="addacademy" component={AddAcademy} options={{headerShown: false}} />
            <Stack.Screen name="addsede" component={AddSede} options={{headerShown: false}} />
            <Stack.Screen name="clasesmuestra" component={ClasesMuestra} options={{headerShown: false}} />
          </Stack.Navigator>
      </NativeBaseProvider>
    </NavigationContainer>
  )
}
