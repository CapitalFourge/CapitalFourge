# Bot de publicación diaria (fase 1: Instagram Reels)

Cada día toma el siguiente video de una carpeta, lo publica como Reel en Instagram y lo pasa a `publicados/`.
Es un solo script de Python (`publicar.py`) que usa solo la librería estándar: no hay que instalar nada.

Usa la API de Instagram **con inicio de sesión de Facebook** (`graph.facebook.com`), porque es la que permite
subir el video desde tu ordenador (subida reanudable a `rupload.facebook.com`) sin alojarlo en una web pública.

## 1. Cuenta de Instagram y página de Facebook

1. Tu cuenta de Instagram debe ser **profesional** (Empresa o Creador): en Instagram, Configuración > Tipo de cuenta.
2. Crea una **página de Facebook** para Capital Fourge (Facebook > Páginas > Crear nueva página).
3. Une la página con la cuenta de Instagram: en la página, Configuración > Cuentas vinculadas > Instagram > Conectar
   (o desde Instagram: Editar perfil > Página).
4. Crea un **portfolio comercial** en <https://business.facebook.com> (Meta Business Suite) y añade la página y la
   cuenta de Instagram (Configuración > Cuentas > Páginas / Cuentas de Instagram).

## 2. Crear la app de Meta (modo desarrollo, gratis)

1. En <https://developers.facebook.com/apps> pulsa **Crear app**, elige el tipo **Empresa** y asóciala a tu portfolio comercial.
2. Añade el producto **API de Instagram** y, en él, la opción **con inicio de sesión de Facebook**.
3. Deja la app en **modo desarrollo**: para publicar en tu propia cuenta no hace falta la revisión de Meta.

## 3. Token de usuario del sistema (no caduca)

1. En Meta Business Suite: **Configuración del negocio > Usuarios > Usuarios del sistema > Añadir**.
   Ponle un nombre (por ejemplo `bot-reels`) y el rol **Administrador**.
2. Con ese usuario seleccionado, **Asignar activos**: la app (control total), la página de Facebook y la cuenta de Instagram
   (control total / administrar contenido).
3. Pulsa **Generar token**, elige la app, caducidad **Nunca** y marca los permisos:
   `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
4. Copia el token en `IG_ACCESS_TOKEN` del `.env`. No caduca, pero deja de valer si lo revocas, cambias permisos o
   quitas activos al usuario del sistema. En ese caso `AVISO.txt` te pedirá generar uno nuevo: repite este paso.
5. **Si el token se filtra** (captura, chat, repositorio…), revócalo en esa misma pantalla del usuario del sistema
   (**Revocar tokens**) y genera otro. Como no caduca, nadie más lo invalidará por ti.

### Sacar `IG_USER_ID`

En una terminal, con tu token, y copia el `id` de `instagram_business_account`
(o usa el Explorador de la API Graph). No pegues el token en la barra del navegador: queda en el historial.

```
curl -H "Authorization: Bearer TU_TOKEN" "https://graph.facebook.com/v27.0/me/accounts?fields=name,instagram_business_account"
```

Copia `.env.example` como `.env` dentro de `social-bot/` y rellena `COLA_DIR`, `IG_USER_ID` e `IG_ACCESS_TOKEN`.
Nunca compartas ni subas el `.env`, ni hagas capturas donde se vea el token. No dejes `social-bot/` ni `COLA_DIR`
en una carpeta sincronizada o compartida (OneDrive, Google Drive…).

## 4. Preparar la cola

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

## 5. Probar sin publicar

Desde la carpeta del repositorio:

```
python social-bot\publicar.py --simular
```

Muestra qué video y qué texto publicaría, sin conectarse a Internet ni mover archivos.
Cuando esté bien, ejecútalo sin `--simular` para publicar de verdad.

## 6. Qué deja el bot en `COLA_DIR`

- `bot.log`: lo que hizo en cada ejecución (nunca incluye el token).
- `AVISO.txt`: aparece solo si algo falla (fecha, video, red y error) y muestra lo de la última ejecución.
  Se borra solo cuando una ejecución sale bien del todo.
  Si un video no tiene `.txt`, se salta, se avisa y se publica el siguiente.
- `estado.json`: en qué redes se publicó cada video. Si una red falla, al día siguiente solo se reintenta esa red.
  Guarda también el contenedor de Instagram antes de publicarlo: si se corta la conexión justo al publicar,
  al día siguiente el bot comprueba si ya salió y no lo publica dos veces.
- `bot.lock`: existe mientras el bot está en marcha, para que dos ejecuciones a la vez no publiquen el mismo video.
  Si quedó de una ejecución interrumpida, se ignora pasada una hora.

El script termina con código 0 si todo fue bien (o la cola está vacía) y distinto de 0 si algo falló.

## 7. Ejecutarlo cada día con el Programador de tareas de Windows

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
