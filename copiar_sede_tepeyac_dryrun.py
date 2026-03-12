"""
Copiar sede Tepeyac a acatenista - DRY RUN (Solo lectura)
=========================================================
Lee la sede Tepeyac de tenistapp@gmail.com y muestra
lo que se crearia en acatenista@gmail.com.

NO ESCRIBE NADA.

Uso:
    python copiar_sede_tepeyac_dryrun.py
"""

import firebase_admin
from firebase_admin import credentials, firestore

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

ORIGEN = "tenistapp@gmail.com"
DESTINO = "acatenista@gmail.com"


def dry_run():
    print("=" * 60)
    print("COPIAR SEDE TEPEYAC - DRY RUN (SOLO LECTURA)")
    print("=" * 60)

    # Leer sede origen
    origen_ref = db.collection("Academias").document(ORIGEN)
    origen_doc = origen_ref.get()

    if not origen_doc.exists:
        print(f"ERROR: Academia {ORIGEN} no existe")
        return

    sedes_origen = origen_ref.collection("Sedes").get()
    sede_tepeyac = None

    print(f"\nSedes en {ORIGEN}:")
    for sede in sedes_origen:
        sd = sede.to_dict()
        print(f"  - {sede.id}: {sd.get('nombre_sede', '?')} (es_default={sd.get('es_default', False)})")
        if sd.get("es_default", False):
            sede_tepeyac = sd
            sede_tepeyac["_id"] = sede.id

    if not sede_tepeyac:
        print("ERROR: No se encontro sede default en origen")
        return

    # Leer sedes destino
    destino_ref = db.collection("Academias").document(DESTINO)
    destino_doc = destino_ref.get()

    if not destino_doc.exists:
        print(f"ERROR: Academia {DESTINO} no existe")
        return

    sedes_destino = destino_ref.collection("Sedes").get()

    print(f"\nSedes en {DESTINO}:")
    for sede in sedes_destino:
        sd = sede.to_dict()
        print(f"  - {sede.id}: {sd.get('nombre_sede', '?')} (es_default={sd.get('es_default', False)})")

    # Verificar que no existe ya una sede Tepeyac en destino
    for sede in sedes_destino:
        sd = sede.to_dict()
        nombre = sd.get("nombre_sede", "").strip().lower()
        if "tepeyac" in nombre:
            print(f"\nADVERTENCIA: Ya existe una sede con 'Tepeyac' en destino: {sede.id} ({sd.get('nombre_sede')})")
            print("No se crearia duplicado.")
            return

    # Mostrar lo que se crearia
    print(f"\n--- SE CREARIA en {DESTINO} ---")
    print(f"  nombre_sede: {sede_tepeyac.get('nombre_sede')}")
    print(f"  direccion_sede: {sede_tepeyac.get('direccion_sede', '')}")
    print(f"  telefono_sede: {sede_tepeyac.get('telefono_sede', '')}")
    print(f"  activa_clases_muestra: {sede_tepeyac.get('activa_clases_muestra', False)}")
    print(f"  activa: True")
    print(f"  es_default: False  (NO es default, Lindavista sigue siendo default)")
    print(f"  numero_canchas: 0")

    print(f"\n--- NO SE MODIFICA ---")
    print(f"  - Sedes existentes en {DESTINO}: sin cambios")
    print(f"  - Clases: sin cambios")
    print(f"  - Jugadores: sin cambios")
    print(f"  - Academia {ORIGEN}: sin cambios")

    print(f"\n{'='*60}")
    print("FIN DRY RUN - No se escribio nada")
    print(f"{'='*60}")


if __name__ == "__main__":
    dry_run()
