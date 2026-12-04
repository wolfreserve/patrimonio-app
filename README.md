# Harlynk Worth (versión de prueba)

App personal de seguimiento de patrimonio (net worth). Se instala en el iPhone desde Safari
(Compartir → Agregar a pantalla de inicio).

- Los datos se guardan **cifrados en el teléfono** (AES-256-GCM, llave derivada de tu código con PBKDF2, 600,000 iteraciones).
- Nada se envía a ningún servidor. Este repositorio solo contiene el código de la app, nunca datos.
- Los respaldos van cifrados y se guardan donde tú elijas (por ejemplo, Google Drive).

Fuentes: Montserrat, bajo la licencia SIL Open Font License 1.1 (ver `fuentes/OFL-Montserrat.txt`).

## Fase privada (desde el 3-dic-2026)
- Harlynk Worth está en fase de prueba privada: solo por invitación, sin registro público.
- La portada (`index.html`) describe la app y tiene el inicio de sesión. No muestra cifras de nadie.
- El código de la app vive en `_fuente/app.js` (GitHub Pages no publica carpetas que empiezan con "_").
  Lo que se publica es `app.bin`, la app cifrada con AES-256-GCM. `app.html` solo la abre con sesión iniciada.
- `acceso.json` guarda una línea cifrada por invitación (sin contraseñas). Para invitar: `/invitar.html` con sesión iniciada.
- Tus datos siguen viviendo solo en tu navegador, cifrados.
