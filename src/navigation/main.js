import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'

//Screens
import NavHome from './navhome'
import NavAcademies from './navacademies'

//Icons
import { Feather } from '@expo/vector-icons'
import { Ionicons } from '@expo/vector-icons'

//Extras
import { main } from '../../assets/extras/colors'

const Tab = createBottomTabNavigator()

const options = (name) => {
    return {
        headerShown: false,
        tabBarIcon: ({focused, color, size}) => {
            return (
                name == "Home" ? <Feather name="home" size={size} color={color} /> :
                name == "Academies" ? <Ionicons name="school" size={size} color={color} /> :
                null
            )
        },
        tabBarShowLabel: false,
        tabBarActiveTintColor: main,
        tabBarHideOnKeyboard: true
    }
}

const Main = () => {
    return (
        <Tab.Navigator>
            <Tab.Screen name="NavHome" component={NavHome} options={options("Home")} />
            <Tab.Screen name="NavAcademies" component={NavAcademies} options={options("Academies")} />
        </Tab.Navigator>
    )
}

export default Main