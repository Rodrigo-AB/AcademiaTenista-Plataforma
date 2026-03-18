import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

docs = db.collection("Academias").document("tenistapp@gmail.com").collection("Clases").get()

ids = []
for doc in docs:
    ids.append(doc.id)

for i in range(len(ids)):
    docs = db.collection("Academias").document("tenistapp@gmail.com").collection("Clases").document(ids[i]).get()
    if len(ids[i].split("-")) == 1:
        print(ids[i],"->",docs.to_dict()["limite_jugadores"])
        db.collection("Academias").document("tenistapp@gmail.com").collection("Clases").document(ids[i]).update({
            "limite_jugadores": int(docs.to_dict()["limite_jugadores"])
        })