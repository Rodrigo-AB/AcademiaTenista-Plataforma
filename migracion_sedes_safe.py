"""
Migracion de Sedes - Version SAFE
===================================
Este script agrega campos sede/sede_default a documentos existentes.

PROTECCIONES:
- Solo usa update() (agrega campos, nunca sobreescribe documentos)
- Guard "if campo not in data" (idempotente, seguro re-ejecutar)
- try/except POR documento (si uno falla, los demas continuan)
- Batches de Firestore (escrituras atomicas en grupos de hasta 50)
- Log detallado a archivo migracion_log_FECHA.txt
- Verificacion automatica post-escritura

Uso:
    python migracion_sedes_safe.py
"""

import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime
import sys

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

ACADEMIAS = {
    "acatenista@gmail.com": "Lindavista",
    "tenistapp@gmail.com": "Tepeyac",
}

BATCH_SIZE = 50

# Log file
timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
log_filename = f"migracion_log_{timestamp}.txt"
log_file = None


def log(msg):
    """Escribe al log y a la consola"""
    print(msg)
    if log_file:
        log_file.write(msg + "\n")
        log_file.flush()


def crear_sede_default(academia_ref, email):
    """Crea sede default si no existe, basada en datos de la academia"""
    log(f"\n  --- Verificando sede default para {email} ---")

    # Verificar si ya existe una sede default
    sedes = academia_ref.collection("Sedes").get()
    for sede in sedes:
        sd = sede.to_dict()
        if sd.get("es_default", False):
            log(f"  Ya existe sede default: {sede.id} ({sd.get('nombre_sede', '?')})")
            return sede.id, sd.get("nombre_sede", "Sede Principal")

    # Leer datos de la academia
    academia_data = academia_ref.get().to_dict()

    sede_data = {
        "nombre_sede": academia_data.get("nombre_academia", "Sede Principal"),
        "direccion_sede": academia_data.get("direccion_academia", ""),
        "telefono_sede": academia_data.get("numero_academia", ""),
        "activa_clases_muestra": True,
        "activa": True,
        "es_default": True,
        "numero_canchas": 0,
        "creado_en": datetime.now()
    }

    new_sede_ref = academia_ref.collection("Sedes").add(sede_data)
    sede_id = new_sede_ref[1].id
    log(f"  Sede default creada: {sede_id}")
    log(f"    nombre_sede: {sede_data['nombre_sede']}")
    log(f"    direccion_sede: {sede_data['direccion_sede']}")

    return sede_id, sede_data["nombre_sede"]


def get_sede_default(academia_ref):
    """Obtiene la sede default de una academia"""
    sedes = academia_ref.collection("Sedes").get()

    for sede in sedes:
        sd = sede.to_dict()
        if sd.get("es_default", False):
            return sede.id, sd.get("nombre_sede", "Sede Principal")

    # Fallback: primera sede
    if len(sedes) > 0:
        sd = sedes[0].to_dict()
        return sedes[0].id, sd.get("nombre_sede", "Sede Principal")

    return None, None


def migrar_clases(academia_ref, email, sede_id, nombre_sede):
    """Agrega campo sede a clases que no lo tienen"""
    log(f"\n  --- Migrando clases de {email} ---")

    clases = academia_ref.collection("Clases").get()
    pendientes = []

    for clase in clases:
        cd = clase.to_dict()
        if "sede" not in cd or not cd["sede"]:
            pendientes.append(clase)

    log(f"  Total clases: {len(clases)}, pendientes: {len(pendientes)}")

    if len(pendientes) == 0:
        log(f"  No hay clases pendientes de migrar")
        return 0, 0

    actualizadas = 0
    errores = 0

    # Procesar en batches
    for i in range(0, len(pendientes), BATCH_SIZE):
        batch = db.batch()
        batch_items = pendientes[i:i + BATCH_SIZE]
        batch_ids = []

        for clase in batch_items:
            try:
                batch.update(clase.reference, {
                    "sede": sede_id,
                    "nombre_sede": nombre_sede
                })
                batch_ids.append(clase.id)
            except Exception as e:
                log(f"  ERROR preparando clase {clase.id}: {e}")
                errores += 1

        try:
            batch.commit()
            actualizadas += len(batch_ids)
            log(f"  Batch {i // BATCH_SIZE + 1}: {len(batch_ids)} clases actualizadas")
            for cid in batch_ids:
                log(f"    + {cid}")
        except Exception as e:
            log(f"  ERROR en batch {i // BATCH_SIZE + 1}: {e}")
            errores += len(batch_ids)
            log(f"  Reintentando documentos individuales del batch fallido...")
            for clase in batch_items:
                try:
                    clase.reference.update({
                        "sede": sede_id,
                        "nombre_sede": nombre_sede
                    })
                    actualizadas += 1
                    errores -= 1
                    log(f"    + {clase.id} (individual OK)")
                except Exception as e2:
                    log(f"    X {clase.id}: {e2}")

    log(f"  Resultado clases: {actualizadas} actualizadas, {errores} errores")
    return actualizadas, errores


def migrar_jugadores(academia_ref, email, sede_id, nombre_sede):
    """Agrega campo sede_default a jugadores que no lo tienen"""
    log(f"\n  --- Migrando jugadores de {email} ---")

    jugadores = academia_ref.collection("Jugador").get()
    pendientes = []

    for jugador in jugadores:
        jd = jugador.to_dict()
        if "sede_default" not in jd or not jd["sede_default"]:
            pendientes.append(jugador)

    log(f"  Total jugadores: {len(jugadores)}, pendientes: {len(pendientes)}")

    if len(pendientes) == 0:
        log(f"  No hay jugadores pendientes de migrar")
        return 0, 0

    actualizados = 0
    errores = 0

    # Procesar en batches
    for i in range(0, len(pendientes), BATCH_SIZE):
        batch = db.batch()
        batch_items = pendientes[i:i + BATCH_SIZE]
        batch_ids = []

        for jugador in batch_items:
            try:
                batch.update(jugador.reference, {
                    "sede_default": sede_id,
                    "nombre_sede_default": nombre_sede
                })
                batch_ids.append(jugador.id)
            except Exception as e:
                log(f"  ERROR preparando jugador {jugador.id}: {e}")
                errores += 1

        try:
            batch.commit()
            actualizados += len(batch_ids)
            log(f"  Batch {i // BATCH_SIZE + 1}: {len(batch_ids)} jugadores actualizados")
            for jid in batch_ids:
                log(f"    + {jid}")
        except Exception as e:
            log(f"  ERROR en batch {i // BATCH_SIZE + 1}: {e}")
            errores += len(batch_ids)
            log(f"  Reintentando documentos individuales del batch fallido...")
            for jugador in batch_items:
                try:
                    jugador.reference.update({
                        "sede_default": sede_id,
                        "nombre_sede_default": nombre_sede
                    })
                    actualizados += 1
                    errores -= 1
                    log(f"    + {jugador.id} (individual OK)")
                except Exception as e2:
                    log(f"    X {jugador.id}: {e2}")

    log(f"  Resultado jugadores: {actualizados} actualizados, {errores} errores")
    return actualizados, errores


def verificar(academia_ref, email, sede_id):
    """Verifica una muestra de documentos post-migracion"""
    log(f"\n  --- Verificacion post-migracion de {email} ---")
    ok = True

    # Verificar muestra de clases
    clases_muestra = academia_ref.collection("Clases").limit(5).get()
    for clase in clases_muestra:
        cd = clase.to_dict()
        if "sede" not in cd or not cd["sede"]:
            log(f"  FALLO: Clase {clase.id} no tiene campo sede")
            ok = False
        elif "nombre_clase" not in cd:
            log(f"  FALLO: Clase {clase.id} perdio campo nombre_clase")
            ok = False
        else:
            log(f"  OK: Clase {clase.id} - sede={cd['sede']}, nombre={cd.get('nombre_clase', '?')}")

    # Verificar muestra de jugadores
    jugadores_muestra = academia_ref.collection("Jugador").limit(5).get()
    for jugador in jugadores_muestra:
        jd = jugador.to_dict()
        if "sede_default" not in jd or not jd["sede_default"]:
            log(f"  FALLO: Jugador {jugador.id} no tiene campo sede_default")
            ok = False
        elif "nombre_jugador" not in jd:
            log(f"  FALLO: Jugador {jugador.id} perdio campo nombre_jugador")
            ok = False
        else:
            log(f"  OK: Jugador {jugador.id} - sede_default={jd['sede_default']}, nombre={jd.get('nombre_jugador', '?')}")

    # Contar pendientes
    clases_sin = sum(1 for c in academia_ref.collection("Clases").get() if "sede" not in c.to_dict() or not c.to_dict()["sede"])
    jugadores_sin = sum(1 for j in academia_ref.collection("Jugador").get() if "sede_default" not in j.to_dict() or not j.to_dict()["sede_default"])

    log(f"  Clases sin sede restantes: {clases_sin}")
    log(f"  Jugadores sin sede_default restantes: {jugadores_sin}")

    if clases_sin > 0 or jugadores_sin > 0:
        ok = False

    return ok


def main():
    global log_file

    log_file = open(log_filename, "w", encoding="utf-8")

    log("=" * 60)
    log("MIGRACION DE SEDES - VERSION SAFE")
    log(f"Fecha: {datetime.now()}")
    log(f"Log: {log_filename}")
    log("=" * 60)

    total_clases = 0
    total_jugadores = 0
    total_errores = 0
    all_ok = True

    for email in ACADEMIAS:
        log(f"\n{'='*40}")
        log(f"Academia: {email}")
        log(f"{'='*40}")

        academia_ref = db.collection("Academias").document(email)
        academia_doc = academia_ref.get()

        if not academia_doc.exists:
            log(f"  ADVERTENCIA: Academia {email} no existe, saltando...")
            continue

        # Crear sede default si no existe
        sede_id, nombre_sede = crear_sede_default(academia_ref, email)

        if not sede_id:
            log(f"  ERROR: No se pudo crear/obtener sede para {email}, saltando...")
            continue

        log(f"  Sede default: {nombre_sede} ({sede_id})")

        # Migrar clases
        c_ok, c_err = migrar_clases(academia_ref, email, sede_id, nombre_sede)
        total_clases += c_ok
        total_errores += c_err

        # Migrar jugadores
        j_ok, j_err = migrar_jugadores(academia_ref, email, sede_id, nombre_sede)
        total_jugadores += j_ok
        total_errores += j_err

        # Verificar
        if not verificar(academia_ref, email, sede_id):
            all_ok = False

    log(f"\n{'='*60}")
    log("RESUMEN FINAL")
    log(f"{'='*60}")
    log(f"Clases actualizadas: {total_clases}")
    log(f"Jugadores actualizados: {total_jugadores}")
    log(f"Errores totales: {total_errores}")
    log(f"Verificacion: {'PASSED' if all_ok else 'FAILED'}")
    log(f"Log guardado en: {log_filename}")
    log(f"{'='*60}")

    if total_errores > 0:
        log("\nADVERTENCIA: Hubo errores. Revisar el log y re-ejecutar si es necesario.")
        log("El script es idempotente - es seguro ejecutarlo multiples veces.")

    log_file.close()

    if not all_ok:
        sys.exit(1)


if __name__ == "__main__":
    main()
