import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from google.cloud.firestore_v1.base_query import FieldFilter,Or

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

#clases1 = db.collection("Academias").document("acatenista@gmail.com").collection("Clases").get()
#clases2 = db.collection("Academias").document("tenistapp@gmail.com").collection("Clases").get()
muestras = db.collection("ClaseMuestra").get()

ids1 = []
ids2 = []

muestras1 = []
muestras2 = []
'''
for clase in clases1:
    if(len(clase.id.split("-")) == 1):
        ids1.append(clase.id)
for clase in clases2:
    if(len(clase.id.split("-")) == 1):
        ids2.append(clase.id)
'''
for muestra in muestras:
    if("academia" in muestra.to_dict()):
        if muestra.to_dict()["academia"] == "acatenista@gmail.com":
            if muestra.to_dict()["asistio"] == False and muestra.to_dict()["checked"] == False:
                muestras1.append({
                    "id": muestra.id,
                    "data": muestra.to_dict()
                })
        else:
            if muestra.to_dict()["asistio"] == False and muestra.to_dict()["checked"] == False:
                muestras2.append({
                    "id": muestra.id,
                    "data": muestra.to_dict()
                })

for muestra in muestras1:
    print(muestra["id"], muestra["data"]["academia"], muestra["data"]["id_clase"])
    print("*****************************************************")
    print("")

for muestra in muestras2:
    print(muestra["id"], muestra["data"]["academia"], muestra["data"]["id_clase"])
    print("*****************************************************")
    print("")