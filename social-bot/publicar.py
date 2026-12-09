"""Publica el siguiente video de la cola en las redes activas (fase 1: Instagram Reels).

Uso: python social-bot/publicar.py [--simular]
Solo librería estándar. Configuración en social-bot/.env (ver .env.example y README.md).
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime
from pathlib import Path

AQUI = Path(__file__).resolve().parent
AVISO_LEGAL = ("Contenido educativo. No es una recomendación de inversión. "
               "Invertir conlleva riesgo de pérdida.")
LIMITE_TEXTO = {"instagram": 2200}
DIAS_RENOVAR_TOKEN = 30
VERSION_API = "v27.0"
SECCION = re.compile(r"^\[(instagram|tiktok|youtube|x)\][ \t]*$", re.M | re.I)


class ErrorBot(Exception):
    """Fallo explicado en español, listo para AVISO.txt."""


def http_real(metodo, url, params=None, cabeceras=None, archivo=None) -> dict:
    """Hace una petición HTTP y devuelve el JSON de respuesta."""
    cabeceras = dict(cabeceras or {})
    datos = None
    if metodo == "GET" and params:
        url += "?" + urllib.parse.urlencode(params)
    elif params:
        datos = urllib.parse.urlencode(params).encode()
    host = urllib.parse.urlparse(url).netloc
    try:
        if archivo is not None:
            with open(archivo, "rb") as f:
                cabeceras["Content-Length"] = str(Path(archivo).stat().st_size)
                peticion = urllib.request.Request(url, data=f, headers=cabeceras, method=metodo)
                with urllib.request.urlopen(peticion, timeout=600) as r:
                    return json.loads(r.read() or b"{}")
        peticion = urllib.request.Request(url, data=datos, headers=cabeceras, method=metodo)
        with urllib.request.urlopen(peticion, timeout=60) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        cuerpo = e.read().decode("utf-8", errors="replace")
        try:
            detalle = json.loads(cuerpo)["error"]["message"]
        except (ValueError, KeyError, TypeError):
            detalle = cuerpo[:300]
        raise ErrorBot(f"{host} respondió con error HTTP {e.code}: {detalle}") from e
    except urllib.error.URLError as e:
        raise ErrorBot(f"No se pudo conectar con {host}: {e.reason}") from e


class Instagram:
    """Publica un Reel con subida reanudable de archivo local (Instagram API con inicio de sesión de Instagram)."""

    def __init__(self, user_id, token, version=VERSION_API, http=http_real,
                 dormir=time.sleep, espera=30, intentos=10):
        self.user_id, self.token, self.version = user_id, token, version
        self.http, self.dormir, self.espera, self.intentos = http, dormir, espera, intentos

    def publicar(self, video: Path, texto: str) -> str:
        base = f"https://graph.instagram.com/{self.version}"
        auth = {"Authorization": f"Bearer {self.token}"}
        contenedor = self.http("POST", f"{base}/{self.user_id}/media",
                               {"media_type": "REELS", "upload_type": "resumable", "caption": texto}, auth)
        cid = contenedor["id"]
        self.http("POST", contenedor["uri"], None,
                  {"Authorization": f"OAuth {self.token}", "offset": "0",
                   "file_size": str(video.stat().st_size)}, video)
        for _ in range(self.intentos):
            estado = self.http("GET", f"{base}/{cid}", {"fields": "status_code"}, auth).get("status_code")
            if estado == "FINISHED":
                break
            if estado in ("ERROR", "EXPIRED"):
                raise ErrorBot(f"Instagram no pudo procesar el video (status_code={estado}).")
            self.dormir(self.espera)
        else:
            raise ErrorBot(f"Tiempo agotado: Instagram no terminó de procesar el video "
                           f"tras {self.intentos * self.espera} segundos.")
        return str(self.http("POST", f"{base}/{self.user_id}/media_publish", {"creation_id": cid}, auth)["id"])


def _instagram(cfg, http, dormir):
    if not cfg.get("IG_USER_ID"):
        raise ErrorBot("Falta IG_USER_ID en social-bot/.env.")
    return Instagram(cfg["IG_USER_ID"], cfg["IG_ACCESS_TOKEN"], cfg.get("IG_API_VERSION") or VERSION_API,
                     http, dormir)


# Cada red: nombre -> fábrica(cfg, http, dormir) que devuelve un objeto con publicar(video, texto) -> str.
# Fase 2: añadir aquí "tiktok", "youtube" y "x".
REGISTRO = {"instagram": _instagram}


def leer_env(ruta: Path) -> dict:
    if not ruta.exists():
        raise ErrorBot(f"No existe {ruta}. Copia .env.example a .env y rellénalo.")
    cfg = {}
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if linea and not linea.startswith("#") and "=" in linea:
            clave, valor = linea.split("=", 1)
            cfg[clave.strip()] = valor.strip().strip("\"'")
    return cfg


def token_vigente(cfg: dict, archivo_token: Path, http, hoy: date) -> str:
    """Devuelve el token a usar; lo renueva si tiene más de 30 días. token.json manda sobre el .env."""
    if archivo_token.exists():
        datos = json.loads(archivo_token.read_text(encoding="utf-8"))
        token, fecha = datos["access_token"], date.fromisoformat(datos["fecha"])
    elif cfg.get("IG_ACCESS_TOKEN"):
        # La fecha real del token del .env no se conoce: se cuenta desde el primer uso.
        token, fecha = cfg["IG_ACCESS_TOKEN"], hoy
        _guardar_token(archivo_token, token, fecha)
    else:
        raise ErrorBot("Falta IG_ACCESS_TOKEN en social-bot/.env.")
    if (hoy - fecha).days > DIAS_RENOVAR_TOKEN:
        respuesta = http("GET", "https://graph.instagram.com/refresh_access_token",
                         {"grant_type": "ig_refresh_token", "access_token": token})
        token = respuesta["access_token"]
        _guardar_token(archivo_token, token, hoy)
    return token


def _guardar_token(archivo_token: Path, token: str, fecha: date):
    archivo_token.write_text(json.dumps({"access_token": token, "fecha": fecha.isoformat()}), encoding="utf-8")


def texto_para(red: str, contenido: str) -> str:
    """Texto de la red (su sección o, sin secciones, todo) con el aviso legal una sola vez al final."""
    partes = SECCION.split(contenido)
    if len(partes) == 1:
        texto = contenido
    else:
        secciones = {partes[i].lower(): partes[i + 1] for i in range(1, len(partes), 2)}
        texto = secciones.get(red, partes[0])
    texto = texto.replace(AVISO_LEGAL, "").strip()
    if not texto:
        raise ErrorBot(f"el .txt no tiene texto para {red}.")
    return f"{texto}\n\n{AVISO_LEGAL}"


def main(argv=None, *, env: Path = AQUI / ".env", archivo_token: Path = AQUI / "token.json",
         http=http_real, dormir=time.sleep, ahora=datetime.now, registro=REGISTRO) -> int:
    parser = argparse.ArgumentParser(description="Publica el siguiente video de la cola.")
    parser.add_argument("--simular", action="store_true", help="recorre el flujo sin red y sin mover archivos")
    simular = parser.parse_args(argv).simular

    try:
        cfg = leer_env(env)
        if not cfg.get("COLA_DIR"):
            raise ErrorBot("Falta COLA_DIR en social-bot/.env.")
        cola = Path(cfg["COLA_DIR"])
        if not (cola / "pendientes").is_dir():
            raise ErrorBot(f"No existe la carpeta {cola / 'pendientes'}.")
        redes = [r.strip().lower() for r in cfg.get("REDES", "instagram").split(",") if r.strip()]
        desconocidas = [r for r in redes if r not in registro]
        if desconocidas:
            raise ErrorBot(f"Redes desconocidas en REDES: {', '.join(desconocidas)}.")
    except ErrorBot as e:
        print(f"ERROR de configuración: {e}", file=sys.stderr)
        return 2

    momento = ahora()
    secretos = [cfg.get("IG_ACCESS_TOKEN", "")]
    log, avisos = [], []

    def ocultar(texto) -> str:
        texto = str(texto)
        for secreto in secretos:
            if secreto:
                texto = texto.replace(secreto, "***")
        return texto

    def anotar(mensaje):
        linea = ocultar(f"{momento:%Y-%m-%d %H:%M:%S} {mensaje}")
        log.append(linea)
        print(linea)

    def avisar(video, red, error):
        avisos.append(ocultar(f"{momento:%Y-%m-%d %H:%M} | video: {video} | red: {red} | error: {error}"))
        anotar(f"AVISO {video} [{red}]: {error}")

    try:
        codigo = 0
        estado_ruta = cola / "estado.json"
        estado = json.loads(estado_ruta.read_text(encoding="utf-8")) if estado_ruta.exists() else {}
        video = None
        for candidato in sorted((cola / "pendientes").glob("*.mp4"), key=lambda p: p.name):
            if candidato.with_suffix(".txt").exists():
                video = candidato
                break
            avisar(candidato.name, "-", "no tiene archivo .txt con el texto; se salta.")
        if video is None:
            avisar("-", "-", "cola vacía: no hay videos pendientes con texto.")
            return 0

        contenido = video.with_suffix(".txt").read_text(encoding="utf-8")
        hechas = estado.setdefault(video.name, {})
        for red in redes:
            if red in hechas:
                anotar(f"{video.name} ya estaba publicado en {red}; no se repite.")
                continue
            try:
                texto = texto_para(red, contenido)
                limite = LIMITE_TEXTO.get(red)
                if limite and len(texto) > limite:
                    raise ErrorBot(f"el texto tiene {len(texto)} caracteres (con el aviso legal) "
                                   f"y {red} admite {limite}. Acórtalo.")
                if simular:
                    anotar(f"[simulación] Publicaría {video.name} en {red} con este texto:\n{texto}")
                    continue
                if red == "instagram":
                    cfg["IG_ACCESS_TOKEN"] = token_vigente(cfg, archivo_token, http, momento.date())
                    secretos.append(cfg["IG_ACCESS_TOKEN"])
                referencia = registro[red](cfg, http, dormir).publicar(video, texto)
            except Exception as e:
                codigo = 1
                avisar(video.name, red, e if isinstance(e, ErrorBot) else f"{type(e).__name__}: {e}")
                continue
            hechas[red] = {"fecha": momento.isoformat(timespec="seconds"), "id": referencia}
            estado_ruta.write_text(json.dumps(estado, indent=2, ensure_ascii=False), encoding="utf-8")
            anotar(f"Publicado {video.name} en {red}: {referencia}")

        if codigo == 0:
            if simular:
                anotar(f"[simulación] Movería {video.name} y {video.stem}.txt a publicados/.")
            else:
                (cola / "publicados").mkdir(exist_ok=True)
                for archivo in (video, video.with_suffix(".txt")):
                    shutil.move(str(archivo), str(cola / "publicados" / archivo.name))
                anotar(f"{video.name} movido a publicados/.")
        return codigo
    except Exception as e:
        avisar("-", "-", f"{type(e).__name__}: {e}")
        return 1
    finally:
        if not simular:
            with open(cola / "bot.log", "a", encoding="utf-8") as f:
                f.write("".join(f"{linea}\n" for linea in log))
            if avisos:
                with open(cola / "AVISO.txt", "a", encoding="utf-8") as f:
                    f.write("".join(f"{aviso}\n" for aviso in avisos))
            else:
                (cola / "AVISO.txt").unlink(missing_ok=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    sys.exit(main())
