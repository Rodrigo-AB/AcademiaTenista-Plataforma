"""
Migracion de Coordenadas - Script idempotente
==============================================
Este script:
1. Itera todas las sedes en Academias/{email}/Sedes/{sedeId}
2. Para sedes con coordenadas == None, actualiza con coordenadas del diccionario COORDENADAS_SEDES
3. Modo dry-run incluido

SEGURIDAD:
- Solo actualiza el campo 'coordenadas', no toca otros campos
- Idempotente: skip sedes que ya tienen coordenadas
- Modo dry-run por defecto

ANTES DE EJECUTAR:
- Hacer backup: gcloud firestore export gs://tenistapp2000.appspot.com/backups/pre-coordenadas-FECHA
- Completar el diccionario COORDENADAS_SEDES con las coordenadas reales de cada sede
- Cambiar DRY_RUN a False cuando estes listo
"""

import firebase_admin
from firebase_admin import credentials, firestore
from datetime import datetime

# Inicializar Firebase
cred = credentials.Certificate("./key.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# Modo dry-run: True = solo muestra que haria, False = aplica cambios
DRY_RUN = True

# Coordenadas hardcoded de las sedes conocidas
# Formato: "email_academia/sedeId": { "lat": XX.XXXXX, "lng": -XX.XXXXX }
# IMPORTANTE: Completar con coordenadas reales antes de ejecutar
COORDENADAS_SEDES = {
    # Ejemplo:
    # "acatenista@gmail.com/ABC123": { "lat": 20.67194, "lng": -103.33813 },
    # "acatenista@gmail.com/DEF456": { "lat": 20.68521, "lng": -103.34975 },
}


def migrar_coordenadas():
    """Migrar coordenadas a sedes existentes"""
    print("\n=== MIGRACION DE COORDENADAS ===")
    print(f"Modo: {'DRY RUN (sin cambios)' if DRY_RUN else 'PRODUCCION (aplicando cambios)'}")

    academias = db.collection("Academias").get()
    total_actualizadas = 0
    total_saltadas = 0
    total_sin_coordenadas = 0

    for academia in academias:
        email = academia.id
        print(f"\nAcademia: {email}")

        sedes = academia.reference.collection("Sedes").get()

        for sede in sedes:
            sede_data = sede.to_dict()
            sede_id = sede.id
            nombre = sede_data.get("nombre_sede", "Sin nombre")
            coordenadas_actuales = sede_data.get("coordenadas")

            # Idempotente: skip si ya tiene coordenadas validas
            if coordenadas_actuales and coordenadas_actuales.get("lat") and coordenadas_actuales.get("lng"):
                print(f"  [{sede_id}] {nombre} - Ya tiene coordenadas ({coordenadas_actuales['lat']}, {coordenadas_actuales['lng']}), saltando...")
                total_saltadas += 1
                continue

            # Buscar en el diccionario hardcoded
            key = f"{email}/{sede_id}"
            if key in COORDENADAS_SEDES:
                nuevas_coordenadas = COORDENADAS_SEDES[key]
                print(f"  [{sede_id}] {nombre} - Asignando coordenadas: ({nuevas_coordenadas['lat']}, {nuevas_coordenadas['lng']})")

                if not DRY_RUN:
                    sede.reference.update({
                        "coordenadas": nuevas_coordenadas
                    })

                total_actualizadas += 1
            else:
                print(f"  [{sede_id}] {nombre} - Sin coordenadas en diccionario, necesita configuracion manual")
                total_sin_coordenadas += 1

    print(f"\n=== RESUMEN ===")
    print(f"Sedes actualizadas: {total_actualizadas}")
    print(f"Sedes ya con coordenadas (saltadas): {total_saltadas}")
    print(f"Sedes sin coordenadas en diccionario: {total_sin_coordenadas}")

    if DRY_RUN:
        print("\n*** DRY RUN - Ningun cambio fue aplicado ***")
        print("*** Cambia DRY_RUN = False para aplicar ***")


if __name__ == "__main__":
    print("=" * 60)
    print("MIGRACION DE COORDENADAS - Script idempotente")
    print("=" * 60)
    print(f"Fecha: {datetime.now()}")

    migrar_coordenadas()
