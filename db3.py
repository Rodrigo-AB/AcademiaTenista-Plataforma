import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from google.cloud.firestore_v1.base_query import FieldFilter,Or

#Creamos nuestras credenciales de la bd
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

docs = db.collection("ClaseMuestra").get()

ids = []
for doc in docs:
    ids.append(doc.id)

for i in range(len(ids)):
    ref = db.collection("ClaseMuestra").document(ids[i]).get()
    if "id_profesor" in ref.to_dict():
        if ref.to_dict()["id_profesor"] == "arturo.gregorio1101@gmail.com":
            print(ids[i], ref.to_dict()["nombre"])