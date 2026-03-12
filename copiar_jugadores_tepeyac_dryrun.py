"""
Copiar jugadores Tepeyac a acatenista - DRY RUN (Solo lectura)
==============================================================
Lee todos los jugadores de tenistapp@gmail.com y compara con
los que ya existen en acatenista@gmail.com.

Reporta: cuantos son nuevos, cuantos ya existen (duplicados).

NO ESCRIBE NADA.

Uso:
    python copiar_jugadores_tepeyac_dryrun.py
"""

import firebase_admin
from firebase_admin import credentials, firestore

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

ORIGEN = "tenistapp@gmail.com"
DESTINO = "acatenista@gmail.com"
SEDE_DESTINO_ID = "3TuYFFWGH673cf2a9j1R"
SEDE_DESTINO_NOMBRE = "Tenista Tepeyac"


def dry_run():
    print("=" * 60)
    print("COPIAR JUGADORES TEPEYAC - DRY RUN (SOLO LECTURA)")
    print("=" * 60)

    # Verificar academias existen
    origen_ref = db.collection("Academias").document(ORIGEN)
    destino_ref = db.collection("Academias").document(DESTINO)

    if not origen_ref.get().exists:
        print(f"ERROR: Academia {ORIGEN} no existe")
        return

    if not destino_ref.get().exists:
        print(f"ERROR: Academia {DESTINO} no existe")
        return

    # Verificar sede destino existe
    sede_doc = destino_ref.collection("Sedes").document(SEDE_DESTINO_ID).get()
    if not sede_doc.exists:
        print(f"ERROR: Sede {SEDE_DESTINO_ID} no existe en {DESTINO}")
        return
    print(f"Sede destino: {sede_doc.to_dict().get('nombre_sede')} ({SEDE_DESTINO_ID})")

    # Leer jugadores origen
    print(f"\nLeyendo jugadores de {ORIGEN}...")
    jugadores_origen = origen_ref.collection("Jugador").get()
    print(f"  Total jugadores en origen: {len(jugadores_origen)}")

    # Leer jugadores destino (para detectar duplicados por document ID)
    print(f"\nLeyendo jugadores de {DESTINO}...")
    jugadores_destino = destino_ref.collection("Jugador").get()
    ids_destino = {j.id for j in jugadores_destino}
    print(f"  Total jugadores en destino: {len(jugadores_destino)}")

    # Comparar
    nuevos = []
    duplicados = []

    for jugador in jugadores_origen:
        if jugador.id in ids_destino:
            duplicados.append(jugador)
        else:
            nuevos.append(jugador)

    # Reporte
    print(f"\n{'='*60}")
    print("RESULTADO DEL ANALISIS")
    print(f"{'='*60}")
    print(f"  Jugadores en origen ({ORIGEN}): {len(jugadores_origen)}")
    print(f"  Jugadores en destino ({DESTINO}): {len(jugadores_destino)}")
    print(f"  Nuevos (se copiarian): {len(nuevos)}")
    print(f"  Duplicados (se saltarian): {len(duplicados)}")

    if duplicados:
        print(f"\n--- DUPLICADOS (mismo document ID) ---")
        for j in duplicados[:10]:
            d = j.to_dict()
            print(f"  - {j.id}: {d.get('nombre_jugador', '?')}")
        if len(duplicados) > 10:
            print(f"  ... y {len(duplicados) - 10} mas")

    if nuevos:
        print(f"\n--- MUESTRA DE NUEVOS (primeros 10) ---")
        for j in nuevos[:10]:
            d = j.to_dict()
            print(f"  - {j.id}: {d.get('nombre_jugador', '?')} | {d.get('correo_jugador', '?')}")
        if len(nuevos) > 10:
            print(f"  ... y {len(nuevos) - 10} mas")

    # Mostrar campos que se modificarian
    print(f"\n--- CAMPOS QUE SE MODIFICARIAN ---")
    print(f"  sede_default: <original> -> {SEDE_DESTINO_ID}")
    print(f"  nombre_sede_default: <original> -> {SEDE_DESTINO_NOMBRE}")
    print(f"  clases_jugador: <original> -> []")
    print(f"  suscripciones_jugador: <original> -> []")
    print(f"  asistencias: <original> -> []")
    print(f"  ultima_asistencia: <original> -> 0000-00-00")

    # Mostrar ejemplo completo de un jugador
    if nuevos:
        ejemplo = nuevos[0]
        d = ejemplo.to_dict()
        print(f"\n--- EJEMPLO: como quedaria el jugador {ejemplo.id} ---")
        for key, val in sorted(d.items()):
            if key == "sede_default":
                print(f"  {key}: {val} -> {SEDE_DESTINO_ID}")
            elif key == "nombre_sede_default":
                print(f"  {key}: {val} -> {SEDE_DESTINO_NOMBRE}")
            elif key == "clases_jugador":
                print(f"  {key}: {val} -> []")
            elif key == "suscripciones_jugador":
                print(f"  {key}: {val} -> []")
            elif key == "asistencias":
                print(f"  {key}: {val} -> []")
            elif key == "ultima_asistencia":
                print(f"  {key}: {val} -> 0000-00-00")
            else:
                print(f"  {key}: {val}")

    print(f"\n{'='*60}")
    print("FIN DRY RUN - No se escribio nada")
    print(f"{'='*60}")


if __name__ == "__main__":
    dry_run()
