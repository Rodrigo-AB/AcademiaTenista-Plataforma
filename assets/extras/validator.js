function validateDate(f){
    let currDate = new Date(f)
    const date = (currDate.getFullYear() + "-" + (currDate.getMonth() + 1) + 
    "-" + currDate.getDate())
    return date
}

function deleteSpaces(value){

}

function validateAddPlayer(data){
    if(!data.apellido_m || !data.apellido_p || !data.clinica || !data.correo || !data.edad || 
    !data.estatura || data.inscripcion == "----/--/--" 
    || data.mensualidad == "----/--/--" || !data.nombre || !data.peso){
        return false
    } else {
        const newData = {
            apellido_m: data.apellido_m.replace(" ", ""),
            apellido_p: data.apellido_p.replace(" ", ""),
            asistencias: data.asistencias,
            clinica: data.clinica,
            correo: data.correo.replace(" ", ""),
            edad: parseInt(data.edad.toString().replace(" ", "")),
            estatura: parseFloat(data.estatura.toString().replace(" ", "")),
            inscripcion: data.inscripcion,
            mensualidad: data.mensualidad,
            nombre: data.nombre.replace(" ", ""),
            peso: parseInt(data.peso.toString().replace(" ", "")),
            ranking: data.ranking
        }

        return newData
    }
}

function guessMonth(m){
    if(m == "01"){
        return "enero"
    } else if(m == "02"){
        return "febrero"
    } else if(m == "03"){
        return "marzo"
    } else if(m == "04"){
        return "abril"
    } else if(m == "05"){
        return "mayo"
    } else if(m == "06"){
        return "junio"
    } else if(m == "07"){
        return "julio"
    } else if(m == "08"){
        return "agosto"
    } else if(m == "09"){
        return "septiembre"
    } else if(m == "10"){
        return "octubre"
    } else if(m == "11"){
        return "noviembre"
    } else if(m == "12"){
        return "diciembre"
    }
}

function guessMonthInverse(f){
    if(m == "enero"){
        return "01"
    } else if(m == "febrero"){
        return "02"
    } else if(m == "marzo"){
        return "03"
    } else if(m == "abril"){
        return "04"
    } else if(m == "mayo"){
        return "05"
    } else if(m == "junio"){
        return "06"
    } else if(m == "julio"){
        return "07"
    } else if(m == "agosto"){
        return "08"
    } else if(m == "septiembre"){
        return "09"
    } else if(m == "octubre"){
        return "10"
    } else if(m == "noviembre"){
        return "11"
    } else if(m == "diciembre"){
        return "12"
    }
}

function decomposeDate(f){
    let currDate = f.split("T")[0].split("-") //Año, mes, dia
    let newDate = currDate[2] + " de " + guessMonth(currDate[1]) + " del " + currDate[0]
    return newDate
}

function getCurrentDate(){
    let currDate = new Date()
    let month = currDate.getMonth() + 1
    if(month.toString().length == 1){
        month = "0" + month
    }
    const date = (currDate.getFullYear() + "-" + month + 
    "-" + currDate.getDate())
    return date 
}

function validatePayment(w, f){
    let currDate = getCurrentDate().split("-").map(v => parseInt(v))
    let oldDate = f.split("T")[0].split("-").map(v => parseInt(v))
    if(w == "mensualidad"){
        if(currDate[1] > oldDate[1]){
            if(currDate[2] >= oldDate[2]){
                return false
            }
        }
        return true
    } else if(w == "inscripcion"){
        if(currDate[0] > oldDate[0]){
            if(currDate[1] >= oldDate[1]){
                if(currDate[2] >= oldDate[2]){
                    return false
                }
            }
        }
        return true
    }
}

function generateKey(){
    var numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    var letters = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"]
    var lettersM = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"]
    var signs = ["!", "$", "&", "/", "?", "¿"]
    var key = ""

    for(let i = 0; i < 6; i++){
        var which = Math.floor(Math.random() * 4)
        if(which == 0){
            let val = Math.floor(Math.random() * 10)
            key += numbers[val]
        } else if(which == 1){
            let val = Math.floor(Math.random() * 26)
            key += letters[val]
        } else if(which == 2){
            let val = Math.floor(Math.random() * 26)
            key += lettersM[val]
        } else if(which == 3){
            let val = Math.floor(Math.random() * 6)
            key += signs[val]
        }
    }
    return key
}

function getAge(d){
    const hoy = new Date()
    const partes = d.split("-")

    const añoNac = parseInt(partes[0], 10)
    const mesNac = parseInt(partes[1], 10)
    const diaNac = parseInt(partes[2], 10)

    let edad = hoy.getFullYear() - añoNac

    // Si aún no ha cumplido años este año, le restamos 1
    if (
        hoy.getMonth() + 1 < mesNac || 
        (hoy.getMonth() + 1 === mesNac && hoy.getDate() < diaNac)
    ) {
        edad--
    }

    return edad
}

//Funcion que obtiene el dia a partir de su numero de dia
function getCurrentDay(d){
    if(d == 1){
        return "Lunes"
    } else if(d == 2){
        return "Martes"
    } else if(d == 3){
        return "Miercoles"
    } else if(d == 4){
        return "Jueves"
    } else if(d == 5){
        return "Viernes"
    } else if(d == 6){
        return "Sabado"
    } else if(d == 7){
        return "Domingo"
    }
}

//Devuelve el nombre del mes a partir de su numero de posicion en int
function guessMonthNumb(m){
    if(m == 1){
        return "Enero"
    } else if(m == 2){
        return "Febrero"
    } else if(m == 3){
        return "Marzo"
    } else if(m == 4){
        return "Abril"
    } else if(m == 5){
        return "Mayo"
    } else if(m == 6){
        return "Junio"
    } else if(m == 7){
        return "Julio"
    } else if(m == 8){
        return "Agosto"
    } else if(m == 9){
        return "Septiembre"
    } else if(m == 10){
        return "Octubre"
    } else if(m == 11){
        return "Noviembre"
    } else if(m == 12){
        return "Diciembre"
    }
}

//Compara dos fechas
function compareDates(d1, d2){
    var f1 = d1.split("-")
    var f2 = d2.split("-")

    if(parseInt(f1[0]) < parseInt(f2[0])){
        return 1 //Es menor
    } else {
        if(parseInt(f1[0]) > parseInt(f2[0])){
            return 2 //Es mayor
        } else {
            if(parseInt(f1[1]) < parseInt(f2[1])){
                return 1 //Es menor
            } else {
                if(parseInt(f1[1]) > parseInt(f2[1])){
                    return 2 //Es mayor
                } else {
                    if(parseInt(f1[2]) < parseInt(f2[2])){
                        return 1 //Es menor
                    } else {
                        if(parseInt(f1[2]) > parseInt(f2[2])){
                            return 2 //Es mayor
                        } else {
                            return 0 //Es igual
                        }
                    }
                }
            }
        }
    }
}

export {
    validateDate,
    validateAddPlayer,
    deleteSpaces,
    decomposeDate,
    validatePayment,
    getCurrentDate,
    generateKey,
    getAge,
    getCurrentDay,
    guessMonthNumb,
    compareDates
}