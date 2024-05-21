# Import module
import pandas as pd
from datetime import date
import re
import firebase_admin
from firebase_admin import credentials, firestore
  
#Formateamos el nombre
def formatName(name):
    try:
        return " ".join(n.capitalize() for n in name.split())
    except AttributeError:
        return ""

#Formateamos la edad
def getAge(d):
    try:
        d = (str)(d).split(" ")[0].split("-")
        day, month, year = d[2], d[1], d[0]

        return year + "-" + month + "-" + day
    except:
        return ""

#Validamos el correo
def validateEmail(email):
    email = (str)(email).replace(" ", "")
    return True if re.match(r"[\w\.]+@[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+", email) else False

#Validamos el telefono
def validatenumber(numb):
    numb = (str)(numb).replace(" ", "")
    return True if re.match(r"[\d]{10}", numb) else False

#Validamos rama
def validateRama(rama):
    rama = rama.replace(" ", "")
    return "Varonil" if rama == "M" else "Femenil" if rama == "F" else ""

#Validamos la categoria
def validateCategoria(cat):
    cats = ["Infantil 4 a 8 años", "Infantil 8 a 12 años", "Juvenil 12 a 18 años", "Adultos"]
    try:
        cat = cat.lower()
        cat = " ".join(cat.split(" ")[0].capitalize() if x == 0 else cat.split(" ")[x] for x in range(len(cat.split(" "))))
        if cat == "Juvenil":
            return cat + " 12 a 18 años"
        else:
            if cat in cats:
                return cat
            
        return ""
    except:
        return ""

#Validamos el nivel
def validateNivel(nivel):
    levs = ["Etapa roja", "Etapa naranja", "Etapa verde", "Clase D", "Clase C", "Clase B", "Clase A", "Profesional"]
    try:
        if nivel == "ROJA":
            return levs[0]
        elif nivel == "NARANJA":
            return levs[1]
        elif nivel == "VERDE":
            return levs[2]
        elif nivel == "D":
            return levs[3]
        elif nivel == "C":
            return levs[4]
        elif nivel == "B":
            return levs[5]
        elif nivel == "A":
            return levs[6]
    except:
        return ""

#Validar inscripcion
def formatInsc(d):
    try:
        d = d.split(" ")[0].split("-")
        day, month, year = d[2], d[1], d[0]
        
        return year + "-" + month + "-" + day

    except:
        return "0000-00-00"

# load excel with its path
file = pd.read_excel("./BDD TENISTAPP.xlsx", sheet_name="TEPEYAC")

insc = file["Inscripcion"]
nombre = file["Nombre"]
edad = file["Nacimiento"]
telefono = file["Numero"]
correo = file["Correo"]
nivel = file["Nivel"]
rama = file["Rama"]

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

cont = 0

for i in range(len(nombre)):
    if(nombre[i] and validateEmail(correo[i]) and validatenumber(telefono[i]) and validateRama(rama[i])):
        data = {
            "asistencias_jugador": 0,
            "categoria_jugador": "",
            "clases_jugador": [],
            "correo_jugador": (str)(correo[i]).replace(" ", ""),
            "edad_jugador": getAge((str)(edad[i])),
            "inscripcion_jugador": formatInsc((str)(insc[i])) if insc[i] else "0000-00-00",
            "mensualidad_jugador": "0000-00-00",
            "nivel_jugador": validateNivel(nivel[i]) if nivel[i] else "",
            "nombre_jugador": formatName(nombre[i]),
            "rama_jugador": validateRama(rama[i]),
            "ranking_jugador": 0,
            "telefono_jugador": (str)(telefono[i]),
            "ultima_asistencia": "0000-00-00"
        }
        
        db.collection("Academias").document("tenistapp@gmail.com").collection("Jugador").document(data["correo_jugador"]).set(data)
        cont += 1

print(cont,"jugadores registrados con exito")