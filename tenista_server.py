import time
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# Configura los datos del correo
EMAIL = "REMOVED_EMAIL"
PASSWORD = "REMOVED"  # Usa una contraseña de aplicación si usas Gmail
DESTINATARIO = "REMOVED_EMAIL"

hora = 1

def enviar_correo(hora):
    msg = MIMEMultipart()
    msg['From'] = EMAIL
    msg['To'] = DESTINATARIO
    msg['Subject'] = 'Notificación automática'

    mensaje = "Te amo x" + str(hora)
    msg.attach(MIMEText(mensaje, 'plain'))

    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(EMAIL, PASSWORD)
        server.send_message(msg)
        server.quit()
        print("Correo", hora)
        hora += 1
    except Exception as e:
        print("Error al enviar el correo:", e)
        time.sleep(1800)
        enviar_correo(hora)

# Loop cada hora
print("INICIO DE SERVIDOR")

while True:
    #enviar_correo(hora)
    time.sleep(3600)  # Esperar una hora
