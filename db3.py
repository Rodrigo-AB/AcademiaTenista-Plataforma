import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

docs = db.collection("Academias").document("acatenista@gmail.com").collection("Jugador").get()

ids = []
for doc in docs:
    ids.append(doc.id)

for i in range(len(ids)):
    docs = db.collection("Academias").document("acatenista@gmail.com").collection("Jugador").document(ids[i]).update({
        "asistencias_jugador": 0
    })
    print(ids[i])