"""Lista las posiciones (tabla `positions`) y las órdenes PENDING (tabla `orders`) con símbolo colombiano. SOLO LECTURA.

Solo hace SELECT en una transacción de solo lectura: no modifica nada.
Sirve para revisar posiciones compradas con precios en COP o con símbolos antiguos (*.BOG, CEMEX),
y órdenes límite pendientes cuyo precio objetivo puede estar en COP.

Conexión (mismas variables que portfolio-manager):
    DB_HOST, DB_PORT (5432), DB_NAME (finsight_db), DB_USER, DB_PASSWORD,
    DB_SSLMODE (por defecto "prefer": usa TLS si el servidor lo admite; pon "require" para una base remota)

El driver de PostgreSQL no está en requirements.txt del servicio. Instálalo aparte:
    pip install "psycopg[binary]"

Uso (desde data-collector/):
    python scripts/listar_posiciones_colombianas.py
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.colombian_stocks import COLOMBIAN_MAP  # noqa: E402

# Símbolos que ya no están en el mapa pero pueden seguir en posiciones antiguas
RETIRED_SYMBOLS = ['CEMEX', 'CEMEXCOL']

QUERY = """
    SELECT id, portfolio_id, symbol, quantity, average_purchase_price, current_price
    FROM positions
    WHERE symbol = ANY(%s) OR symbol LIKE '%%.BOG' OR symbol LIKE '%%.CL'
    ORDER BY symbol, id
"""

PENDING_ORDERS_QUERY = """
    SELECT id, portfolio_id, symbol, type, quantity, target_price, status
    FROM orders
    WHERE status = 'PENDING' AND (symbol = ANY(%s) OR symbol LIKE '%%.BOG' OR symbol LIKE '%%.CL')
    ORDER BY symbol, id
"""


def colombian_symbols():
    return sorted(set(COLOMBIAN_MAP) | set(COLOMBIAN_MAP.values()) | set(RETIRED_SYMBOLS))


def main():
    argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter).parse_args()
    try:
        import psycopg
    except ImportError:
        sys.exit('Falta el driver de PostgreSQL: pip install "psycopg[binary]"')

    with psycopg.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "finsight_db"),
        user=os.getenv("DB_USER", "user"),
        password=os.getenv("DB_PASSWORD", ""),
        sslmode=os.getenv("DB_SSLMODE", "prefer"),
    ) as conn:
        conn.read_only = True
        rows = conn.execute(QUERY, (colombian_symbols(),)).fetchall()
        orders = conn.execute(PENDING_ORDERS_QUERY, (colombian_symbols(),)).fetchall()
        conn.rollback()

    print("# Posiciones")
    print("id\tportfolio_id\tsymbol\tquantity\taverage_purchase_price\tcurrent_price")
    for row in rows:
        print("\t".join(str(v) for v in row))
    print("\n# Órdenes PENDING")
    print("id\tportfolio_id\tsymbol\ttype\tquantity\ttarget_price\tstatus")
    for row in orders:
        print("\t".join(str(v) for v in row))
    print(f"{len(rows)} posiciones y {len(orders)} órdenes pendientes con símbolo colombiano", file=sys.stderr)


if __name__ == "__main__":
    main()
