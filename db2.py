import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

docs = db.collection("Academias").document("acatenista@gmail.com").collection("Historial").get()

ids = []
for doc in docs:
    ids.append(doc.id)

for i in range(len(ids)):
    docs = db.collection("Academias").document("acatenista@gmail.com").collection("Historial").document(ids[i]).collection("Historial").get()
    print(ids[i])
    for doc in docs:
        mes = int(doc.to_dict()["fecha_clase"].split("-")[2])

        if(mes < 17):
            db.collection("Academias").document("acatenista@gmail.com").collection("Historial").document(ids[i]).collection("Historial").document(doc.id).delete()