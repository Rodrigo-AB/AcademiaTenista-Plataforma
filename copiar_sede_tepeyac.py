"""
Copiar sede Tepeyac a acatenista
================================
Copia la sede default de tenistapp@gmail.com a acatenista@gmail.com
como sede NO default.

Solo crea 1 documento en la subcolleccion Sedes. No modifica nada mas.

Uso:
    python copiar_sede_tepeyac.py
"""

import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

ORIGEN = "tenistapp@gmail.com"
DESTINO = "acatenista@gmail.com"


def copiar():
    print("=" * 60)
    print("COPIAR SEDE TEPEYAC A ACATENISTA")
    print(f"Fecha: {datetime.now()}")
    print("=" * 60)

    # Leer sede origen
    origen_ref = db.collection("Academias").document(ORIGEN)
    sedes_origen = origen_ref.collection("Sedes").get()

    sede_tepeyac = None
    for sede in sedes_origen:
        sd = sede.to_dict()
        if sd.get("es_default", False):
            sede_tepeyac = sd
            break

    if not sede_tepeyac:
        print("ERROR: No se encontro sede default en origen")
        return

    print(f"Sede origen: {sede_tepeyac.get('nombre_sede')}")

    # Verificar destino
    destino_ref = db.collection("Academias").document(DESTINO)
    sedes_destino = destino_ref.collection("Sedes").get()

    for sede in sedes_destino:
        sd = sede.to_dict()
        nombre = sd.get("nombre_sede", "").strip().lower()
        if "tepeyac" in nombre:
            print(f"ABORTADO: Ya existe sede con 'Tepeyac' en destino: {sede.id} ({sd.get('nombre_sede')})")
            return

    # Crear sede en destino
    nueva_sede = {
        "nombre_sede": sede_tepeyac.get("nombre_sede", ""),
        "direccion_sede": sede_tepeyac.get("direccion_sede", ""),
        "telefono_sede": sede_tepeyac.get("telefono_sede", ""),
        "activa_clases_muestra": sede_tepeyac.get("activa_clases_muestra", False),
        "activa": True,
        "es_default": False,
        "numero_canchas": 0,
        "creado_en": datetime.now()
    }

    new_ref = destino_ref.collection("Sedes").add(nueva_sede)
    new_id = new_ref[1].id
    print(f"\nSede creada exitosamente: {new_id}")
    print(f"  nombre_sede: {nueva_sede['nombre_sede']}")
    print(f"  direccion_sede: {nueva_sede['direccion_sede']}")
    print(f"  es_default: False")

    # Verificar
    verificar = destino_ref.collection("Sedes").document(new_id).get()
    if verificar.exists:
        print(f"\nVerificacion: OK - sede {new_id} existe en destino")
    else:
        print(f"\nVerificacion: FALLO - sede no encontrada")

    print(f"\n{'='*60}")
    print("COMPLETADO")
    print(f"{'='*60}")


if __name__ == "__main__":
    copiar()
