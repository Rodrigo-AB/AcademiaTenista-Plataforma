"""
Migracion de Sedes - DRY RUN (Solo lectura)
=============================================
Este script NO escribe nada en Firestore.
Solo lee y reporta el estado actual de los datos.

Uso:
    python migracion_sedes_dryrun.py
"""

import firebase_admin
from firebase_admin import credentials, firestore

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

ACADEMIAS = [
    "acatenista@gmail.com",
    "tenistapp@gmail.com",
]


def dry_run():
    print("=" * 60)
    print("MIGRACION DE SEDES - DRY RUN (SOLO LECTURA)")
    print("=" * 60)
    print()

    for email in ACADEMIAS:
        academia_ref = db.collection("Academias").document(email)
        academia_doc = academia_ref.get()

        if not academia_doc.exists:
            print(f"Academia: {email} - NO EXISTE, saltando...")
            print()
            continue

        academia_data = academia_doc.to_dict()
        print(f"Academia: {email}")
        print(f"  Nombre: {academia_data.get('nombre_academia', '?')}")

        # Leer sedes
        sedes = academia_ref.collection("Sedes").get()
        sede_default_id = None
        sede_default_nombre = None

        print(f"  Sedes encontradas: {len(sedes)}")
        for sede in sedes:
            sd = sede.to_dict()
            es_def = sd.get("es_default", False)
            print(f"    - {sede.id}: {sd.get('nombre_sede', '?')} (es_default={es_def}, activa={sd.get('activa', '?')})")
            if es_def:
                sede_default_id = sede.id
                sede_default_nombre = sd.get("nombre_sede", "?")

        if not sede_default_id and len(sedes) > 0:
            # Usar la primera sede como fallback
            sede_default_id = sedes[0].id
            sede_default_nombre = sedes[0].to_dict().get("nombre_sede", "?")
            print(f"  NOTA: No hay sede con es_default=True, se usaria la primera: {sede_default_id}")

        if not sede_default_id:
            print(f"  ERROR: No hay sedes configuradas para esta academia")
            print()
            continue

        print(f"  Sede default: {sede_default_nombre} ({sede_default_id})")

        # Analizar clases
        clases = academia_ref.collection("Clases").get()
        clases_con_sede = 0
        clases_sin_sede = 0

        for clase in clases:
            cd = clase.to_dict()
            if "sede" in cd and cd["sede"]:
                clases_con_sede += 1
            else:
                clases_sin_sede += 1

        # Analizar subclases (documentos con IDs que contienen "-")
        # Las subclases ya estan incluidas en la coleccion Clases

        print(f"  Clases total: {len(clases)}")
        print(f"    Con campo sede: {clases_con_sede}")
        print(f"    Sin campo sede: {clases_sin_sede}")

        # Analizar jugadores
        jugadores = academia_ref.collection("Jugador").get()
        jugadores_con_sede = 0
        jugadores_sin_sede = 0

        for jugador in jugadores:
            jd = jugador.to_dict()
            if "sede_default" in jd and jd["sede_default"]:
                jugadores_con_sede += 1
            else:
                jugadores_sin_sede += 1

        print(f"  Jugadores total: {len(jugadores)}")
        print(f"    Con campo sede_default: {jugadores_con_sede}")
        print(f"    Sin campo sede_default: {jugadores_sin_sede}")

        # Resumen de acciones
        print()
        if clases_sin_sede > 0:
            print(f"  ACCION: Agregar sede=\"{sede_default_id}\" y nombre_sede=\"{sede_default_nombre}\" a {clases_sin_sede} clases")
        else:
            print(f"  OK: Todas las clases ya tienen campo sede")

        if jugadores_sin_sede > 0:
            print(f"  ACCION: Agregar sede_default=\"{sede_default_id}\" y nombre_sede_default=\"{sede_default_nombre}\" a {jugadores_sin_sede} jugadores")
        else:
            print(f"  OK: Todos los jugadores ya tienen campo sede_default")

        if clases_sin_sede == 0 and jugadores_sin_sede == 0:
            print(f"  === MIGRACION YA COMPLETADA PARA ESTA ACADEMIA ===")

        print()

    print("=" * 60)
    print("FIN DEL DRY RUN - No se escribio nada en Firestore")
    print("=" * 60)


if __name__ == "__main__":
    dry_run()
