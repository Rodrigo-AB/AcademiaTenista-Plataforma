"""
Migracion de Sedes - Script idempotente
========================================
Este script:
1. CREA documentos de Sedes en subcollecciones nuevas (no toca nada existente)
2. AGREGA campos 'sede' a Clases existentes (sin modificar campos existentes)
3. AGREGA campos 'sede_default' a Jugadores existentes (sin modificar campos existentes)

SEGURIDAD:
- Solo agrega, nunca modifica ni borra
- Idempotente: puede ejecutarse multiples veces sin efectos secundarios
- Si un documento ya tiene el campo 'sede', no lo sobreescribe

ANTES DE EJECUTAR:
- Hacer backup: gcloud firestore export gs://tenistapp2000.appspot.com/backups/pre-sedes-FECHA
"""

import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# Academias conocidas y sus datos de sede default
ACADEMIAS = {
    "acatenista@gmail.com": {
        "activa_clases_muestra": True,
    },
    "tenistapp@gmail.com": {
        "activa_clases_muestra": False,
    }
}

def crear_sedes_default():
    """Paso 1: Crear documentos de Sedes para cada academia existente"""
    print("\n=== PASO 1: Crear sedes default ===")

    resultado = {}

    for email, config in ACADEMIAS.items():
        print(f"\nProcesando academia: {email}")

        # Leer datos de la academia
        academia_ref = db.collection("Academias").document(email)
        academia_doc = academia_ref.get()

        if not academia_doc.exists:
            print(f"  ADVERTENCIA: Academia {email} no existe, saltando...")
            continue

        academia_data = academia_doc.to_dict()

        # Verificar si ya existe una sede default
        sedes_ref = academia_ref.collection("Sedes")
        sedes_existentes = sedes_ref.where("es_default", "==", True).get()

        if len(sedes_existentes) > 0:
            sede_id = sedes_existentes[0].id
            print(f"  Ya existe sede default: {sede_id}, saltando creacion...")
        else:
            # Crear sede default con datos de la academia
            sede_data = {
                "nombre_sede": academia_data.get("nombre_academia", "Sede Principal"),
                "direccion_sede": academia_data.get("direccion_academia", ""),
                "telefono_sede": academia_data.get("numero_academia", ""),
                "activa_clases_muestra": config["activa_clases_muestra"],
                "activa": True,
                "es_default": True,
                "numero_canchas": 0,
                "horarios_operacion": [],
                "coordenadas": None,
                "logo_url": "",
                "creado_en": datetime.now()
            }

            # Crear documento nuevo
            new_sede_ref = sedes_ref.add(sede_data)
            sede_id = new_sede_ref[1].id
            print(f"  Sede default creada: {sede_id}")
            print(f"    nombre_sede: {sede_data['nombre_sede']}")
            print(f"    direccion_sede: {sede_data['direccion_sede']}")
            print(f"    activa_clases_muestra: {sede_data['activa_clases_muestra']}")

        resultado[email] = sede_id

    return resultado


def agregar_sede_a_clases(sedes_default):
    """Paso 2: Agregar campo 'sede' a clases existentes (sin tocar campos existentes)"""
    print("\n=== PASO 2: Agregar sede a clases ===")

    for email, sede_id in sedes_default.items():
        print(f"\nProcesando clases de: {email}")
        academia_ref = db.collection("Academias").document(email)

        # Obtener nombre de la sede
        sede_doc = academia_ref.collection("Sedes").document(sede_id).get()
        nombre_sede = sede_doc.to_dict().get("nombre_sede", "Sede Principal") if sede_doc.exists else "Sede Principal"

        clases = academia_ref.collection("Clases").get()
        cont = 0
        skip = 0

        for clase in clases:
            clase_data = clase.to_dict()

            # Idempotente: solo agregar si no tiene campo 'sede'
            if "sede" not in clase_data:
                clase.reference.update({
                    "sede": sede_id,
                    "nombre_sede": nombre_sede
                })
                cont += 1
            else:
                skip += 1

        print(f"  Clases actualizadas: {cont}")
        print(f"  Clases ya con sede (saltadas): {skip}")


def agregar_sede_a_jugadores(sedes_default):
    """Paso 3: Agregar campo 'sede_default' a jugadores existentes"""
    print("\n=== PASO 3: Agregar sede_default a jugadores ===")

    for email, sede_id in sedes_default.items():
        print(f"\nProcesando jugadores de: {email}")
        academia_ref = db.collection("Academias").document(email)

        # Obtener nombre de la sede
        sede_doc = academia_ref.collection("Sedes").document(sede_id).get()
        nombre_sede = sede_doc.to_dict().get("nombre_sede", "Sede Principal") if sede_doc.exists else "Sede Principal"

        jugadores = academia_ref.collection("Jugador").get()
        cont = 0
        skip = 0

        for jugador in jugadores:
            jugador_data = jugador.to_dict()

            # Idempotente: solo agregar si no tiene campo 'sede_default'
            if "sede_default" not in jugador_data:
                jugador.reference.update({
                    "sede_default": sede_id,
                    "nombre_sede_default": nombre_sede
                })
                cont += 1
            else:
                skip += 1

        print(f"  Jugadores actualizados: {cont}")
        print(f"  Jugadores ya con sede (saltados): {skip}")


def verificar_migracion(sedes_default):
    """Paso 4: Verificar integridad de la migracion"""
    print("\n=== PASO 4: Verificacion ===")

    for email, sede_id in sedes_default.items():
        print(f"\nVerificando academia: {email}")
        academia_ref = db.collection("Academias").document(email)

        # Verificar sede existe
        sede = academia_ref.collection("Sedes").document(sede_id).get()
        assert sede.exists, f"ERROR: Sede {sede_id} no existe!"
        print(f"  Sede {sede_id}: OK")

        # Verificar muestra de clases
        clases = academia_ref.collection("Clases").limit(3).get()
        for clase in clases:
            d = clase.to_dict()
            assert "sede" in d, f"ERROR: Clase {clase.id} no tiene campo 'sede'"
            assert "nombre_clase" in d, f"ERROR: Clase {clase.id} perdio campo 'nombre_clase'"
            print(f"  Clase {clase.id}: sede={d['sede']}, nombre_clase={d.get('nombre_clase', '?')} - OK")

        # Verificar muestra de jugadores
        jugadores = academia_ref.collection("Jugador").limit(3).get()
        for jugador in jugadores:
            d = jugador.to_dict()
            assert "sede_default" in d, f"ERROR: Jugador {jugador.id} no tiene campo 'sede_default'"
            assert "nombre_jugador" in d, f"ERROR: Jugador {jugador.id} perdio campo 'nombre_jugador'"
            print(f"  Jugador {jugador.id}: sede_default={d['sede_default']}, nombre={d.get('nombre_jugador', '?')} - OK")

    print("\n=== MIGRACION COMPLETADA EXITOSAMENTE ===")


if __name__ == "__main__":
    print("=" * 60)
    print("MIGRACION DE SEDES - Script idempotente")
    print("=" * 60)
    print(f"Fecha: {datetime.now()}")

    # Paso 1: Crear sedes default
    sedes_default = crear_sedes_default()
    print(f"\nSedes default: {sedes_default}")

    if not sedes_default:
        print("ERROR: No se pudieron crear/encontrar sedes default. Abortando.")
        exit(1)

    # Paso 2: Agregar sede a clases
    agregar_sede_a_clases(sedes_default)

    # Paso 3: Agregar sede a jugadores
    agregar_sede_a_jugadores(sedes_default)

    # Paso 4: Verificar
    verificar_migracion(sedes_default)
