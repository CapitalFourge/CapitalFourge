# Bot de publicación diaria (fase 1: Instagram Reels)

Cada día toma el siguiente video de una carpeta, lo publica como Reel en Instagram y lo pasa a `publicados/`.
Es un solo script de Python (`publicar.py`) que usa solo la librería estándar: no hay que instalar nada.

## 1. Crear la app de Meta (modo desarrollo, gratis)

1. Tu cuenta de Instagram debe ser **profesional** (Empresa o Creador): en Instagram, Configuración > Tipo de cuenta.
2. Entra en <https://developers.facebook.com/apps>, pulsa **Crear app** y elige el caso de uso
   **Administrar mensajes y contenido en Instagram** (Instagram API con inicio de sesión de Instagram).
3. Deja la app en **modo desarrollo**. No hace falta pasar la revisión de Meta para publicar en tu propia cuenta.
4. En **Roles de la app > Roles**, añade tu cuenta de Instagram como **Evaluador de Instagram** y acepta la invitación
   desde Instagram (Configuración > Apps y sitios web > Invitaciones de evaluador).
5. En **Instagram > Configuración de la API con inicio de sesión de Instagram**, en "Generar tokens de acceso",
   pulsa **Añadir cuenta**, inicia sesión y concede los permisos `instagram_business_basic` e
   `instagram_business_content_publish`.

## 2. Sacar `IG_USER_ID` y el token

- En esa misma pantalla, pulsa **Generar token** junto a tu cuenta. Es un token **de larga duración (60 días)**.
  Cópialo en `IG_ACCESS_TOKEN`. El bot lo renueva solo cuando tiene más de 30 días y guarda el nuevo en
  `social-bot/token.json` (si ese archivo existe, manda sobre el `.env`).
- La misma pantalla muestra el **ID de la cuenta de Instagram**. Si no lo ves, pégalo en el navegador
  (con tu token) y copia el campo `user_id`:
  `https://graph.instagram.com/v27.0/me?fields=user_id,username&access_token=TU_TOKEN`
- Copia `.env.example` como `.env` dentro de `social-bot/` y rellena `COLA_DIR`, `IG_USER_ID` e `IG_ACCESS_TOKEN`.
  Nunca compartas ni subas el `.env` ni `token.json`.

Si el token caduca (más de 60 días sin que el bot se ejecute), genera otro, ponlo en `.env` y borra `token.json`.

## 3. Preparar la cola

```
COLA_DIR\
  pendientes\
    001-que-es-un-etf.mp4
    001-que-es-un-etf.txt
    002-interes-compuesto.mp4
    002-interes-compuesto.txt
  publicados\
```

- Cada `.mp4` lleva al lado un `.txt` con el **mismo nombre** y el texto de la publicación.
- Se publica primero el que va antes por orden alfabético: numera los archivos `001-`, `002-`…
- El `.txt` puede tener una sección por red; si no tiene secciones, el texto vale para todas:

  ```
  [instagram]
  Qué es un ETF en 30 segundos #finanzas
  [youtube]
  Qué es un ETF (la primera línea será el título)
  ```
- El bot añade al final, si no está ya: *Contenido educativo. No es una recomendación de inversión. Invertir conlleva riesgo de pérdida.*
- Instagram admite 2.200 caracteres contando ese aviso. Si te pasas, no publica y te avisa.
- El video debe cumplir los requisitos de Reels de Meta (MP4, H.264, entre 3 s y 15 min, vertical 9:16 recomendado).

## 4. Probar sin publicar

Desde la carpeta del repositorio:

```
python social-bot\publicar.py --simular
```

Muestra qué video y qué texto publicaría, sin conectarse a Internet ni mover archivos.
Cuando esté bien, ejecútalo sin `--simular` para publicar de verdad.

## 5. Qué deja el bot en `COLA_DIR`

- `bot.log`: lo que hizo en cada ejecución (nunca incluye el token).
- `AVISO.txt`: aparece solo si algo falla (fecha, video, red y error). Se borra solo cuando una ejecución sale bien del todo.
  Si un video no tiene `.txt`, se salta, se avisa y se publica el siguiente.
- `estado.json`: en qué redes se publicó cada video. Si una red falla, al día siguiente solo se reintenta esa red.

El script termina con código 0 si todo fue bien (o la cola está vacía) y distinto de 0 si algo falló.

## 6. Ejecutarlo cada día con el Programador de tareas de Windows

En una terminal (cmd), cambiando las rutas por las tuyas (comprueba la de Python con `where python`):

```
schtasks /Create /TN "CapitalFourge\PublicarReel" /SC DAILY /ST 18:00 /TR "\"C:\Ruta\a\python.exe\" \"C:\Ruta\a\Capital-Fourge\social-bot\publicar.py\"" /F
```

- Probar ya: `schtasks /Run /TN "CapitalFourge\PublicarReel"`
- Ver la tarea: `schtasks /Query /TN "CapitalFourge\PublicarReel" /V /FO LIST`
- Borrarla: `schtasks /Delete /TN "CapitalFourge\PublicarReel" /F`

El ordenador debe estar encendido y con tu sesión iniciada a esa hora.

## Pruebas

```
python -m pytest social-bot -q
```

Usan un HTTP falso: nunca se conectan a Instagram ni usan claves reales.

## Añadir otra red (fase 2)

Crea una clase con `publicar(video: Path, texto: str) -> str`, regístrala en `REGISTRO` de `publicar.py`
con su nombre (`tiktok`, `youtube`, `x`) y añádelo a `REDES` en el `.env`.
