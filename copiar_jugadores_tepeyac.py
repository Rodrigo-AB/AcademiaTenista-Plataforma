"""
Copiar jugadores de Tepeyac a acatenista
========================================
Copia todos los jugadores de tenistapp@gmail.com a acatenista@gmail.com,
asignandolos a la sede Tepeyac.

- Copia todos los campos del jugador
- Sobreescribe sede_default, nombre_sede_default
- Limpia clases_jugador, suscripciones_jugador, asistencias, ultima_asistencia
- Salta jugadores que ya existen en destino (mismo document ID)
- Usa batches de 50 para eficiencia

Uso:
    python copiar_jugadores_tepeyac.py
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
SEDE_DESTINO_ID = "3TuYFFWGH673cf2a9j1R"
SEDE_DESTINO_NOMBRE = "Tenista Tepeyac"
BATCH_SIZE = 50
LOG_FILE = f"copiar_jugadores_log_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"


def log(msg, file_handle):
    print(msg)
    file_handle.write(msg + "\n")


def copiar():
    with open(LOG_FILE, "w", encoding="utf-8") as f:
        log("=" * 60, f)
        log("COPIAR JUGADORES TEPEYAC A ACATENISTA", f)
        log(f"Fecha: {datetime.now()}", f)
        log("=" * 60, f)

        # Verificar academias
        origen_ref = db.collection("Academias").document(ORIGEN)
        destino_ref = db.collection("Academias").document(DESTINO)

        if not origen_ref.get().exists:
            log(f"ERROR: Academia {ORIGEN} no existe", f)
            return

        if not destino_ref.get().exists:
            log(f"ERROR: Academia {DESTINO} no existe", f)
            return

        # Verificar sede destino
        sede_doc = destino_ref.collection("Sedes").document(SEDE_DESTINO_ID).get()
        if not sede_doc.exists:
            log(f"ERROR: Sede {SEDE_DESTINO_ID} no existe en {DESTINO}", f)
            return
        log(f"Sede destino: {sede_doc.to_dict().get('nombre_sede')} ({SEDE_DESTINO_ID})", f)

        # Leer jugadores origen
        log(f"\nLeyendo jugadores de {ORIGEN}...", f)
        jugadores_origen = origen_ref.collection("Jugador").get()
        log(f"  Total jugadores en origen: {len(jugadores_origen)}", f)

        # Leer IDs de jugadores destino
        log(f"Leyendo jugadores de {DESTINO}...", f)
        jugadores_destino = destino_ref.collection("Jugador").get()
        ids_destino = {j.id for j in jugadores_destino}
        log(f"  Total jugadores en destino (pre-copia): {len(jugadores_destino)}", f)

        # Filtrar nuevos
        nuevos = [j for j in jugadores_origen if j.id not in ids_destino]
        saltados = len(jugadores_origen) - len(nuevos)

        log(f"\n  Nuevos a copiar: {len(nuevos)}", f)
        log(f"  Saltados (ya existen): {saltados}", f)

        if not nuevos:
            log("\nNo hay jugadores nuevos que copiar. Terminando.", f)
            return

        # Copiar en batches
        log(f"\nIniciando copia en batches de {BATCH_SIZE}...", f)
        copiados = 0
        errores = 0

        for i in range(0, len(nuevos), BATCH_SIZE):
            batch = db.batch()
            lote = nuevos[i:i + BATCH_SIZE]

            for jugador in lote:
                data = jugador.to_dict()

                # Modificar campos
                data["sede_default"] = SEDE_DESTINO_ID
                data["nombre_sede_default"] = SEDE_DESTINO_NOMBRE
                data["clases_jugador"] = []
                data["suscripciones_jugador"] = []
                data["asistencias"] = []
                data["ultima_asistencia"] = "0000-00-00"

                dest_doc_ref = destino_ref.collection("Jugador").document(jugador.id)
                batch.set(dest_doc_ref, data)

            try:
                batch.commit()
                copiados += len(lote)
                log(f"  Batch {i // BATCH_SIZE + 1}: {len(lote)} jugadores copiados (total: {copiados})", f)
            except Exception as e:
                errores += len(lote)
                log(f"  ERROR en batch {i // BATCH_SIZE + 1}: {e}", f)

        # Resumen
        log(f"\n{'='*60}", f)
        log("RESUMEN DE COPIA", f)
        log(f"{'='*60}", f)
        log(f"  Jugadores en origen: {len(jugadores_origen)}", f)
        log(f"  Saltados (ya existian): {saltados}", f)
        log(f"  Copiados exitosamente: {copiados}", f)
        log(f"  Errores: {errores}", f)

        # Verificacion post-copia
        log(f"\n--- VERIFICACION POST-COPIA ---", f)
        jugadores_destino_post = destino_ref.collection("Jugador").get()
        log(f"  Jugadores en destino (post-copia): {len(jugadores_destino_post)}", f)
        log(f"  Diferencia: +{len(jugadores_destino_post) - len(jugadores_destino)}", f)

        # Verificar muestra
        muestra = destino_ref.collection("Jugador").limit(5).get()
        log(f"\n--- MUESTRA DE VERIFICACION (primeros 5) ---", f)
        for j in muestra:
            d = j.to_dict()
            log(f"  - {j.id}: {d.get('nombre_jugador', '?')} | sede={d.get('sede_default', '?')} | clases={d.get('clases_jugador', '?')}", f)

        log(f"\n{'='*60}", f)
        log(f"COMPLETADO - Log guardado en {LOG_FILE}", f)
        log(f"{'='*60}", f)


if __name__ == "__main__":
    copiar()
