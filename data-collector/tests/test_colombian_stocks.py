"""Acciones colombianas: símbolos BVC (.CL) y conversión COP -> USD. Sin red: yfinance y Redis simulados."""
import importlib
import os
import sys
from unittest.mock import MagicMock, patch

import pandas as pd
import pytest

API_HEADERS = {"X-API-Key": "test-key"}

# Tabla de la especificación: símbolo de la app -> símbolo Yahoo correcto
EXPECTED = {
    'EC': 'ECOPETROL.CL', 'ECOPETROL': 'ECOPETROL.CL',
    'AVAL': 'GRUPOAVAL.CL',
    'PF': 'PFAVAL.CL',
    'BANCOLOMBIA': 'CIBEST.CL', 'BANCO': 'CIBEST.CL',
    'CIBEST': 'CIBEST.CL',
    'ETB': 'ETB.CL',
    'ISA': 'ISA.CL', 'BOGOTA': 'BOGOTA.CL', 'CELSIA': 'CELSIA.CL',
    'CEMARGOS': 'CEMARGOS.CL',
}


class FakeTicker:
    def __init__(self, last_price=None, hist=None, info=None):
        self.fast_info = {'last_price': last_price}
        self._hist = hist if hist is not None else pd.DataFrame()
        self.info = info or {}

    def history(self, period=None):
        return self._hist


def fake_yf(tickers):
    """Sustituye yfinance.Ticker; un símbolo no previsto falla como si Yahoo no respondiera."""
    def ticker(symbol):
        if symbol not in tickers:
            raise RuntimeError(f"network call not allowed in tests: {symbol}")
        return tickers[symbol]
    return patch("yfinance.Ticker", side_effect=ticker)


@pytest.fixture
def oracle_mod():
    import src.application.price_oracle as mod
    return mod


@pytest.fixture
def oracle(oracle_mod):
    fake_redis = MagicMock()
    with patch.object(oracle_mod.redis, "from_url", return_value=fake_redis):
        o = oracle_mod.PriceOracle(redis_upstash_url="redis://fake", connect_local=False)
    return o


@pytest.fixture
def main_mod():
    """Importa main.py sin Redis real, sin .env, sin gRPC ni planificador."""
    env = {"RENDER": "true", "SERVICE_API_KEY": "test-key"}
    with patch.dict(os.environ, env), \
         patch("dotenv.load_dotenv"), \
         patch("src.infrastructure.grpc_server.serve"), \
         patch("apscheduler.schedulers.background.BackgroundScheduler"):
        os.environ.pop("SPRING_REDIS_URL", None)
        os.environ.pop("DB_MONGO_HOST", None)
        sys.modules.pop("main", None)
        mod = importlib.import_module("main")
    yield mod
    sys.modules.pop("main", None)


@pytest.fixture
def client(main_mod):
    from fastapi.testclient import TestClient
    return TestClient(main_mod.app)


# --- 1/2. Una sola lista y símbolos correctos ---

def test_single_map_shared_by_all_modules(oracle_mod, main_mod):
    import src.colombian_stocks as cs
    import src.infrastructure.grpc_server as grpc_server
    assert oracle_mod.COLOMBIAN_MAP is cs.COLOMBIAN_MAP
    assert main_mod.COLOMBIAN_MAP is cs.COLOMBIAN_MAP
    assert grpc_server.COLOMBIAN_MAP is cs.COLOMBIAN_MAP


@pytest.mark.parametrize("symbol,expected", EXPECTED.items())
def test_resolve_colombian_symbols_without_network(symbol, expected, oracle_mod, main_mod):
    import src.infrastructure.grpc_server as grpc_server
    with fake_yf({}):  # cualquier llamada a yfinance falla
        assert oracle_mod.resolve_yfinance_symbol(symbol) == expected
        assert main_mod.resolve_yfinance_symbol(symbol) == expected
        assert grpc_server.resolve_yfinance_symbol(symbol) == expected


# --- 3/5. Precio en USD y sin tasa, sin precio ---

def test_colombian_price_is_converted_to_usd_and_cached_with_usd_key(oracle):
    with fake_yf({"ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(4000.0)}):
        price = oracle.fetch_and_cache("ECOPETROL")
    assert price == pytest.approx(0.5)
    oracle.r_upstash.set.assert_called_once_with("price:ECOPETROL.CL:USD", "0.5", ex=3600)


class LastTradeDaysAgoTicker(FakeTicker):
    """Como GRUPOAVAL.CL: sin last_price ni cierre de hoy; el último cierre está dentro de 5 días."""
    def __init__(self, close_5d):
        super().__init__(None)
        self._close_5d = close_5d

    def history(self, period=None):
        if period == '5d' and self._close_5d is not None:
            return pd.DataFrame({"Close": [self._close_5d]}, index=pd.DatetimeIndex(["2026-12-08"]))
        return pd.DataFrame()


def test_illiquid_colombian_stock_uses_last_close_of_5_days(oracle):
    with fake_yf({"GRUPOAVAL.CL": LastTradeDaysAgoTicker(400.0), "COP=X": FakeTicker(4000.0)}):
        assert oracle.fetch_and_cache("AVAL") == pytest.approx(0.1)
    oracle.r_upstash.set.assert_called_once_with("price:GRUPOAVAL.CL:USD", "0.1", ex=3600)


def test_no_close_in_5_days_is_an_error(oracle):
    with fake_yf({"GRUPOAVAL.CL": LastTradeDaysAgoTicker(None), "COP=X": FakeTicker(4000.0)}):
        with pytest.raises(RuntimeError):
            oracle.fetch_and_cache("AVAL")
    oracle.r_upstash.set.assert_not_called()


def test_non_colombian_price_unchanged(oracle):
    with fake_yf({"AAPL": FakeTicker(190.0)}):
        assert oracle.fetch_and_cache("AAPL") == 190.0
    oracle.r_upstash.set.assert_called_once_with("price:AAPL", "190.0", ex=3600)


def test_colombian_price_without_rate_raises_and_caches_nothing(oracle):
    with fake_yf({"CIBEST.CL": FakeTicker(80940.0), "COP=X": FakeTicker(None)}):
        with pytest.raises(RuntimeError):
            oracle.fetch_and_cache("CIBEST")
    oracle.r_upstash.set.assert_not_called()


def test_batch_fetches_cop_rate_once(client):
    tickers = {"ECOPETROL.CL": FakeTicker(2000.0), "CIBEST.CL": FakeTicker(80000.0),
               "ISA.CL": FakeTicker(20000.0), "COP=X": FakeTicker(4000.0)}
    with fake_yf(tickers) as ticker:
        r = client.get("/prices/batch", params={"symbols": "ECOPETROL,CIBEST,ISA"}, headers=API_HEADERS)
    assert r.json()["prices"] == pytest.approx({"ECOPETROL": 0.5, "CIBEST": 20.0, "ISA": 5.0})
    assert [c.args[0] for c in ticker.call_args_list].count("COP=X") == 1


def test_cop_rate_expires_after_ttl(oracle, oracle_mod):
    tickers = {"ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(4000.0)}
    with fake_yf(tickers), patch.object(oracle_mod.time, "monotonic", return_value=1000.0):
        oracle.fetch_and_cache("ECOPETROL")
    tickers["COP=X"] = FakeTicker(2000.0)
    with fake_yf(tickers), patch.object(oracle_mod.time, "monotonic",
                                        return_value=1000.0 + oracle_mod.COP_RATE_TTL_SECONDS):
        assert oracle.fetch_and_cache("ECOPETROL") == pytest.approx(1.0)


def test_invalid_cop_rate_is_not_cached(oracle):
    with fake_yf({"ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(0.0)}):
        with pytest.raises(RuntimeError):
            oracle.fetch_and_cache("ECOPETROL")
    with fake_yf({"ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(4000.0)}):
        assert oracle.fetch_and_cache("ECOPETROL") == pytest.approx(0.5)


def test_rest_price_endpoints_return_usd(client):
    tickers = {"ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(4000.0)}
    with fake_yf(tickers):
        r = client.get("/price/ECOPETROL", headers=API_HEADERS)
        assert r.json()["price"] == pytest.approx(0.5)
        r = client.get("/price/ondemand/EC", headers=API_HEADERS)
        assert r.json()["price"] == pytest.approx(0.5)


def test_rest_price_without_rate_is_an_error(client):
    with fake_yf({"ECOPETROL.CL": FakeTicker(2000.0)}):
        r = client.get("/price/ondemand/ECOPETROL", headers=API_HEADERS)
    assert r.json()["status"] == "failed"
    assert "price" not in r.json()


def test_grpc_price_returns_usd(oracle):
    import src.infrastructure.grpc_server as grpc_server
    servicer = grpc_server.FinancialDataServicer.__new__(grpc_server.FinancialDataServicer)
    servicer.oracle = oracle
    request = MagicMock(symbol="BANCOLOMBIA")
    with fake_yf({"CIBEST.CL": FakeTicker(80000.0), "COP=X": FakeTicker(4000.0)}):
        response = servicer.GetStockPrice(request, MagicMock())
    assert response.price == pytest.approx(20.0)


# --- 6. Un fallo no tumba el lote ---

def test_batch_failing_symbol_is_null_others_priced(client):
    tickers = {"AAPL": FakeTicker(190.0), "ECOPETROL.CL": FakeTicker(2000.0), "COP=X": FakeTicker(4000.0)}
    # BROKEN.CL no existe en el simulador: falla como si Yahoo no respondiera
    with fake_yf(tickers):
        r = client.get("/prices/batch", params={"symbols": "AAPL,BROKEN.CL,ECOPETROL"}, headers=API_HEADERS)
    assert r.status_code == 200
    prices = r.json()["prices"]
    assert prices["AAPL"] == 190.0
    assert prices["BROKEN.CL"] is None
    assert prices["ECOPETROL"] == pytest.approx(0.5)


# --- 4. Historial en USD ---

def _ohlc(days, values, volume=1000.0):
    idx = pd.DatetimeIndex(days, tz="America/Bogota")
    return pd.DataFrame({"Open": values, "High": values, "Low": values, "Close": values,
                         "Volume": [volume] * len(values)}, index=idx)


def test_history_converts_with_daily_rate_and_previous_day_fallback(client):
    hist = _ohlc(["2026-12-07", "2026-12-08", "2026-12-09"], [4000.0, 8000.0, 9000.0])
    # Falta la tasa del 08: usa la del 07
    rates = pd.DataFrame({"Close": [4000.0, 3000.0]},
                         index=pd.DatetimeIndex(["2026-12-07", "2026-12-09"], tz="Europe/London"))
    tickers = {
        "ECOPETROL.CL": FakeTicker(hist=hist, info={"marketCap": 12_000_000.0}),
        "COP=X": FakeTicker(hist=rates),
    }
    with fake_yf(tickers):
        r = client.get("/price/history/ECOPETROL", params={"days": 3}, headers=API_HEADERS)
    points = r.json()
    assert [p["close"] for p in points] == pytest.approx([1.0, 2.0, 3.0])
    assert [p["open"] for p in points] == pytest.approx([1.0, 2.0, 3.0])
    assert [p["high"] for p in points] == pytest.approx([1.0, 2.0, 3.0])
    assert [p["low"] for p in points] == pytest.approx([1.0, 2.0, 3.0])
    assert [p["market_cap"] for p in points] == pytest.approx([3000.0, 3000.0, 4000.0])
    assert [p["volume"] for p in points] == [1000.0, 1000.0, 1000.0]


def test_history_without_rate_returns_error_not_cop(client):
    hist = _ohlc(["2026-12-07"], [4000.0])
    tickers = {"ECOPETROL.CL": FakeTicker(hist=hist), "COP=X": FakeTicker(hist=pd.DataFrame({"Close": []}, index=pd.DatetimeIndex([])))}
    with fake_yf(tickers):
        r = client.get("/price/history/ECOPETROL", headers=API_HEADERS)
    assert "error" in r.json()[0]
    assert "close" not in r.json()[0]


def test_history_illiquid_uses_last_close_of_5_days(client):
    # AVAL sin operaciones hoy: el historial de 1 día sale vacío; el de 5 días tiene cierres
    class ByPeriod(FakeTicker):
        def history(self, period=None):
            return _ohlc(["2026-12-08", "2026-12-09"], [600.0, 695.0]) if period == "5d" else pd.DataFrame()
    rates = pd.DataFrame({"Close": [3475.0, 3475.0]},
                         index=pd.DatetimeIndex(["2026-12-08", "2026-12-09"], tz="Europe/London"))
    with fake_yf({"GRUPOAVAL.CL": ByPeriod(), "COP=X": FakeTicker(hist=rates)}):
        r = client.get("/price/history/AVAL", params={"days": 1}, headers=API_HEADERS)
    points = r.json()
    assert len(points) == 1
    assert points[0]["timestamp"] == "2026-12-09"
    assert points[0]["close"] == pytest.approx(0.2)


def test_history_non_colombian_unchanged(client):
    hist = _ohlc(["2026-12-07"], [190.0])
    with fake_yf({"AAPL": FakeTicker(hist=hist, info={"marketCap": 5.0, "symbol": "AAPL"})}):
        r = client.get("/price/history/AAPL", headers=API_HEADERS)
    assert r.json()[0]["close"] == 190.0
    assert r.json()[0]["market_cap"] == 5.0


# --- 7. Catálogo y nombres ---

def test_catalog_names(client):
    assets = {a["symbol"]: a["name"] for a in client.get("/assets/categorized", headers=API_HEADERS).json()}
    assert assets["ECOPETROL"] == "Ecopetrol S.A."
    assert assets["AVAL"] == "Grupo Aval (ordinaria)"
    assert assets["PF"] == "Grupo Aval (preferencial)"
    assert assets["BANCOLOMBIA"] == "Grupo Cibest (antes Bancolombia)"
    assert assets["CIBEST"] == "Grupo Cibest"
    assert assets["ETB"] == "ETB"
    assert assets["CEMARGOS"] == "Cementos Argos"
    assert "CEMEX" not in assets
    assert "Pfizer" not in " ".join(assets.values())

    symbols = client.get("/assets/symbols", headers=API_HEADERS).json()
    assert "CEMARGOS" in symbols and "CEMEX" not in symbols


def test_search_uses_new_names(client):
    r = client.post("/assets/search", json={"query": "argos"}, headers=API_HEADERS)
    assert [a["symbol"] for a in r.json()] == ["CEMARGOS"]


def test_grpc_catalog_names():
    import src.infrastructure.grpc_server as grpc_server
    servicer = grpc_server.FinancialDataServicer.__new__(grpc_server.FinancialDataServicer)
    assets = {a.symbol: a.name for a in servicer.GetCategorizedAssets(MagicMock(), MagicMock()).assets}
    assert assets["PF"] == "Grupo Aval (preferencial)"
    assert assets["CEMARGOS"] == "Cementos Argos"
    assert "CEMEX" not in assets
    symbols = servicer.GetAvailableSymbols(MagicMock(), MagicMock()).symbols
    assert "CEMARGOS" in symbols and "CEMEX" not in symbols


# --- 9. Endpoint de depuración fuera ---

def test_debug_api_key_endpoint_removed(client):
    assert client.get("/debug/api-key", headers=API_HEADERS).status_code == 404


# --- 10. Script de revisión (solo lectura) ---

def test_listing_script_is_read_only(capsys):
    import types
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
    import listar_posiciones_colombianas as script

    conn = MagicMock()
    conn.__enter__.return_value = conn
    conn.execute.return_value.fetchall.side_effect = [
        [(1, 7, "ECOPETROL", 10, 2000.0, 2100.0)],
        [(2, 7, "CIBEST", "BUY_LIMIT", 1, 80000.0, "PENDING")],
    ]
    fake_psycopg = types.SimpleNamespace(connect=MagicMock(return_value=conn))
    with patch.dict(os.environ), patch.dict(sys.modules, {"psycopg": fake_psycopg}), \
         patch.object(sys, "argv", ["script"]):
        os.environ.pop("DB_SSLMODE", None)
        script.main()

    assert conn.read_only is True
    assert fake_psycopg.connect.call_args.kwargs["sslmode"] == "prefer"
    assert conn.execute.call_count == 2
    (positions_sql, (symbols,)), (orders_sql, _) = [c.args for c in conn.execute.call_args_list]
    for sql in (positions_sql, orders_sql):
        assert sql.strip().upper().startswith("SELECT")
        assert not any(w in sql.upper() for w in ("UPDATE", "INSERT", "DELETE", "DROP", "ALTER"))
    assert "FROM orders" in orders_sql and "status = 'PENDING'" in orders_sql
    assert {"ECOPETROL", "ECOPETROL.CL", "CEMEX", "CEMARGOS"} <= set(symbols)
    conn.commit.assert_not_called()
    out = capsys.readouterr().out
    assert "ECOPETROL" in out and "BUY_LIMIT" in out
