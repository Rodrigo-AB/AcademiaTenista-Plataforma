import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from pandas import ExcelWriter

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

players = db.collection("Academias").document("acatenista@gmail.com").collection("Jugador").get()

lista = []
for player in players:
    p = player.to_dict()
    
    lista.append([
        p["nombre_jugador"],
        p["correo_jugador"],
        p["telefono_jugador"],
        p["rama_jugador"],
        p["categoria_jugador"],
        p["nivel_jugador"],
        p["edad_jugador"]
    ])

df = pd.DataFrame(lista, columns=["Nombre", "Correo", "Telefono", "Rama", "Categoria", "Nivel", "Fecha de nacimiento"])
writer = ExcelWriter("Asociados_Lindavista.xlsx")
df.to_excel(writer, "Asociados_Lindavista", index=False)
writer.close()