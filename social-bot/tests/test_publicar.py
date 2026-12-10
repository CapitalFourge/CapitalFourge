import io
import json
import os
import urllib.error
from datetime import datetime

import pytest

import publicar
from publicar import AVISO_LEGAL, ErrorBot, main

TOKEN = "TOKEN-FALSO-123"
AHORA = datetime(2026, 12, 9, 8, 0, 0)


class HttpFalso:
    """Imita las respuestas de Instagram y apunta cada llamada."""

    def __init__(self, estados=("FINISHED",), error=None, corte_en_publish=False, uri=None):
        self.llamadas = []
        self.estados = list(estados)
        self.error = error
        self.corte_en_publish = corte_en_publish
        self.uri = uri or "https://rupload.facebook.com/ig-api-upload/v27.0/C1"

    def __call__(self, metodo, url, params=None, cabeceras=None, archivo=None):
        self.llamadas.append((metodo, url, params, cabeceras, archivo))
        if self.error:
            raise self.error
        if url.endswith("/media"):
            return {"id": "C1", "uri": self.uri}
        if "rupload" in url:
            return {"success": True, "message": "Upload successful."}
        if url.endswith("/media_publish"):
            if self.corte_en_publish:  # Meta publica pero la respuesta no llega
                raise ErrorBot("No se pudo conectar con graph.facebook.com: timed out")
            return {"id": "M1"}
        return {"status_code": self.estados.pop(0) if len(self.estados) > 1 else self.estados[0]}

    def creaciones(self):
        return [c for c in self.llamadas if c[1].endswith("/media")]

    def publicaciones(self):
        return [c for c in self.llamadas if c[1].endswith("/media_publish")]


class RedFalsa:
    def __init__(self):
        self.publicados = []

    def publicar(self, video, texto):
        self.publicados.append(video.name)
        return "falsa-1"


@pytest.fixture
def bot(tmp_path):
    cola = tmp_path / "cola"
    (cola / "pendientes").mkdir(parents=True)
    (cola / "publicados").mkdir()
    env = tmp_path / ".env"

    class Bot:
        pass

    b = Bot()
    b.cola, b.pend, b.publ = cola, cola / "pendientes", cola / "publicados"

    def configurar(redes="instagram"):
        env.write_text(f"COLA_DIR={cola}\nIG_USER_ID=1784\nIG_ACCESS_TOKEN={TOKEN}\nREDES={redes}\n",
                       encoding="utf-8")

    def video(nombre, texto="Hola finanzas"):
        (b.pend / f"{nombre}.mp4").write_bytes(b"0123456789")
        if texto is not None:
            (b.pend / f"{nombre}.txt").write_text(texto, encoding="utf-8")

    def correr(http=None, argv=(), ahora=AHORA, registro=None):
        return main(list(argv), env=env, http=http or HttpFalso(),
                    dormir=lambda s: None, ahora=lambda: ahora, registro=registro or publicar.REGISTRO)

    def leer(nombre):
        ruta = cola / nombre
        return ruta.read_text(encoding="utf-8") if ruta.exists() else ""

    b.configurar, b.video, b.correr, b.leer = configurar, video, correr, leer
    configurar()
    return b


def test_elige_el_primero_por_orden_alfabetico(bot):
    for nombre in ("003-c", "001-a", "002-b"):
        bot.video(nombre)
    assert bot.correr() == 0
    assert sorted(p.name for p in bot.publ.iterdir()) == ["001-a.mp4", "001-a.txt"]
    assert (bot.pend / "002-b.mp4").exists() and (bot.pend / "003-c.mp4").exists()


def test_exito_mueve_a_publicados_registra_estado_y_borra_aviso(bot):
    bot.video("001-a")
    (bot.cola / "AVISO.txt").write_text("fallo viejo", encoding="utf-8")
    assert bot.correr() == 0
    assert not (bot.pend / "001-a.mp4").exists() and not (bot.pend / "001-a.txt").exists()
    assert (bot.publ / "001-a.mp4").exists() and (bot.publ / "001-a.txt").exists()
    estado = json.loads(bot.leer("estado.json"))
    assert estado["001-a.mp4"]["instagram"]["id"] == "M1"
    assert not (bot.cola / "AVISO.txt").exists()
    assert "Publicado 001-a.mp4 en instagram" in bot.leer("bot.log")


@pytest.mark.parametrize("http", [
    HttpFalso(error=ErrorBot("graph.facebook.com respondió con error HTTP 500: caído")),
    HttpFalso(estados=("IN_PROGRESS", "ERROR")),
    HttpFalso(estados=("IN_PROGRESS",)),
], ids=["error_http", "status_error", "tiempo_agotado"])
def test_fallo_de_instagram_deja_el_video_y_avisa(bot, http):
    bot.video("001-a")
    assert bot.correr(http) != 0
    assert (bot.pend / "001-a.mp4").exists() and (bot.pend / "001-a.txt").exists()
    aviso = bot.leer("AVISO.txt")
    assert "001-a.mp4" in aviso and "instagram" in aviso
    assert http.publicaciones() == []


def test_solo_reintenta_la_red_que_fallo(bot):
    bot.configurar("instagram,falsa")
    falsa = RedFalsa()
    registro = {**publicar.REGISTRO, "falsa": lambda *args: falsa}
    bot.video("001-a")

    assert bot.correr(HttpFalso(estados=("ERROR",)), registro=registro) == 1
    assert falsa.publicados == ["001-a.mp4"]
    assert (bot.pend / "001-a.mp4").exists()

    http = HttpFalso()
    assert bot.correr(http, registro=registro) == 0
    assert falsa.publicados == ["001-a.mp4"]  # no se duplica
    assert len(http.publicaciones()) == 1
    estado = json.loads(bot.leer("estado.json"))["001-a.mp4"]
    assert set(estado) == {"instagram", "falsa"}
    assert (bot.publ / "001-a.mp4").exists()


def test_video_sin_txt_se_salta_y_se_avisa(bot):
    bot.video("001-a", texto=None)
    bot.video("002-b")
    assert bot.correr() == 0
    assert (bot.pend / "001-a.mp4").exists()
    assert (bot.publ / "002-b.mp4").exists()
    assert "001-a.mp4" in bot.leer("AVISO.txt")


def test_cola_vacia_avisa_y_sale_con_cero(bot):
    http = HttpFalso()
    assert bot.correr(http) == 0
    assert http.llamadas == []
    assert "cola vacía" in bot.leer("AVISO.txt")


@pytest.mark.parametrize("contenido", ["Hola", f"Hola\n\n{AVISO_LEGAL}", f"{AVISO_LEGAL}\nHola"])
def test_aviso_legal_una_sola_vez_al_final(contenido):
    texto = publicar.texto_para("instagram", contenido)
    assert texto.count(AVISO_LEGAL) == 1 and texto.endswith(AVISO_LEGAL)


def test_secciones_por_red_y_texto_entero_sin_secciones():
    contenido = "[instagram]\nTexto IG\n[tiktok]\nTexto TT\n[youtube]\nTítulo\nDesc\n[x]\nTexto X"
    assert publicar.texto_para("instagram", contenido) == f"Texto IG\n\n{AVISO_LEGAL}"
    assert publicar.texto_para("tiktok", contenido) == f"Texto TT\n\n{AVISO_LEGAL}"
    assert publicar.texto_para("instagram", "Todo\nel texto") == f"Todo\nel texto\n\n{AVISO_LEGAL}"


def test_las_cuatro_llamadas_de_instagram_en_orden(bot):
    bot.video("001-a", "[instagram]\nMi reel\n[x]\nOtro")
    http = HttpFalso(estados=("IN_PROGRESS", "FINISHED"))
    assert bot.correr(http) == 0
    base = "https://graph.facebook.com/v27.0"
    bearer = {"Authorization": f"Bearer {TOKEN}"}
    assert http.llamadas == [
        ("POST", f"{base}/1784/media",
         {"media_type": "REELS", "upload_type": "resumable", "caption": f"Mi reel\n\n{AVISO_LEGAL}"}, bearer, None),
        ("POST", "https://rupload.facebook.com/ig-api-upload/v27.0/C1", None,
         {"Authorization": f"OAuth {TOKEN}", "offset": "0", "file_size": "10"}, bot.pend / "001-a.mp4"),
        ("GET", f"{base}/C1", {"fields": "status_code"}, bearer, None),
        ("GET", f"{base}/C1", {"fields": "status_code"}, bearer, None),
        ("POST", f"{base}/1784/media_publish", {"creation_id": "C1"}, bearer, None),
    ]


def test_simular_no_usa_red_ni_mueve_archivos(bot, capsys):
    bot.video("001-a")
    http = HttpFalso(error=AssertionError("no debe usar la red"))
    assert bot.correr(http, argv=["--simular"]) == 0
    assert http.llamadas == []
    assert (bot.pend / "001-a.mp4").exists() and (bot.pend / "001-a.txt").exists()
    assert not (bot.cola / "estado.json").exists() and not (bot.cola / "bot.log").exists()
    salida = capsys.readouterr().out
    assert "Publicaría 001-a.mp4 en instagram" in salida and "Movería 001-a.mp4" in salida


def _urlopen_con_error(error):
    """urlopen falso que responde un error HTTP 400 de la API Graph."""
    def urlopen_falso(peticion, timeout):
        cuerpo = json.dumps({"error": error}).encode()
        raise urllib.error.HTTPError(peticion.full_url, 400, "Bad Request", {}, io.BytesIO(cuerpo))
    return urlopen_falso


def test_token_nunca_aparece_en_log_ni_aviso(bot, monkeypatch, capsys):
    monkeypatch.setattr(publicar.urllib.request, "urlopen", _urlopen_con_error(
        {"message": f"Invalid parameter {TOKEN}", "type": "GraphMethodException", "code": 100}))
    bot.video("001-a")
    assert bot.correr(publicar.http_real) == 1
    aviso, log = bot.leer("AVISO.txt"), bot.leer("bot.log")
    assert "error HTTP 400" in aviso
    assert TOKEN not in aviso and TOKEN not in log and TOKEN not in capsys.readouterr().out


@pytest.mark.parametrize("error", [
    {"message": "Error validating access token", "type": "OAuthException", "code": 190},
    {"message": "Session has expired", "type": "OAuthException", "code": 102},
], ids=["codigo_190", "oauth_exception"])
def test_error_de_token_pide_generar_uno_nuevo(bot, monkeypatch, error):
    monkeypatch.setattr(publicar.urllib.request, "urlopen", _urlopen_con_error(error))
    bot.video("001-a")
    assert bot.correr(publicar.http_real) == 1
    aviso = bot.leer("AVISO.txt")
    assert "genera un token nuevo" in aviso and "README.md" in aviso
    assert (bot.pend / "001-a.mp4").exists()


def test_texto_de_mas_de_2200_caracteres_no_se_publica(bot):
    bot.video("001-a", "a" * (2200 - len(AVISO_LEGAL) - 1))  # + "\n\n" + aviso = 2201
    http = HttpFalso()
    assert bot.correr(http) == 1
    assert http.llamadas == []
    assert (bot.pend / "001-a.mp4").exists()
    assert "2201 caracteres" in bot.leer("AVISO.txt")


def test_respuesta_perdida_de_media_publish_no_duplica_el_reel(bot):
    bot.video("001-a")
    http1 = HttpFalso(corte_en_publish=True)
    assert bot.correr(http1) == 1
    assert json.loads(bot.leer("estado.json"))["001-a.mp4"]["instagram"] == {"contenedor": "C1"}
    assert (bot.pend / "001-a.mp4").exists()

    http2 = HttpFalso(estados=("PUBLISHED",))
    assert bot.correr(http2) == 0
    assert http2.creaciones() == [] and http2.publicaciones() == []
    assert len(http1.publicaciones()) + len(http2.publicaciones()) == 1
    assert json.loads(bot.leer("estado.json"))["001-a.mp4"]["instagram"]["id"] == "contenedor C1"
    assert (bot.publ / "001-a.mp4").exists()


def test_contenedor_listo_de_ayer_solo_se_publica(bot):
    bot.video("001-a")
    assert bot.correr(HttpFalso(corte_en_publish=True)) == 1
    http = HttpFalso(estados=("FINISHED",))
    assert bot.correr(http) == 0
    assert http.creaciones() == [] and len(http.publicaciones()) == 1


def test_contenedor_caducado_se_crea_de_nuevo(bot):
    bot.video("001-a")
    assert bot.correr(HttpFalso(corte_en_publish=True)) == 1
    http = HttpFalso(estados=("EXPIRED", "FINISHED"))
    assert bot.correr(http) == 0
    assert len(http.creaciones()) == 1 and len(http.publicaciones()) == 1


def test_no_envia_el_token_a_una_uri_de_subida_ajena(bot):
    bot.video("001-a")
    http = HttpFalso(uri="https://ejemplo.com/subida")
    assert bot.correr(http) == 1
    assert not any("ejemplo.com" in c[1] for c in http.llamadas)
    assert "dirección de subida inesperada" in bot.leer("AVISO.txt")


def test_otra_ejecucion_en_marcha_no_publica(bot):
    bot.video("001-a")
    (bot.cola / "bot.lock").touch()
    http = HttpFalso()
    assert bot.correr(http) == 1
    assert http.llamadas == [] and (bot.pend / "001-a.mp4").exists()
    assert "otra ejecución" in bot.leer("AVISO.txt")
    assert (bot.cola / "bot.lock").exists()


def test_candado_viejo_no_bloquea_y_se_borra_al_terminar(bot):
    bot.video("001-a")
    candado = bot.cola / "bot.lock"
    candado.touch()
    hace_dos_horas = candado.stat().st_mtime - 7200
    os.utime(candado, (hace_dos_horas, hace_dos_horas))
    assert bot.correr() == 0
    assert not candado.exists() and (bot.publ / "001-a.mp4").exists()


def test_aviso_solo_guarda_la_ultima_ejecucion(bot):
    bot.video("001-a")
    (bot.cola / "AVISO.txt").write_text("aviso de otro día", encoding="utf-8")
    assert bot.correr(HttpFalso(estados=("ERROR",))) == 1
    assert "aviso de otro día" not in bot.leer("AVISO.txt")
