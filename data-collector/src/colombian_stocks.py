"""Acciones colombianas (BVC): símbolo de la app -> símbolo de Yahoo, y conversión COP -> USD.

Yahoo usa el sufijo `.CL` para la Bolsa de Valores de Colombia y da esos precios en pesos (COP).
"""

COLOMBIAN_MAP = {
    'EC': 'ECOPETROL.CL', 'ECOPETROL': 'ECOPETROL.CL',
    'AVAL': 'GRUPOAVAL.CL',
    'PF': 'PFAVAL.CL',
    'BANCOLOMBIA': 'CIBEST.CL', 'BANCO': 'CIBEST.CL',
    'CIBEST': 'CIBEST.CL',
    'ETB': 'ETB.CL',
    'ISA': 'ISA.CL',
    'BOGOTA': 'BOGOTA.CL',
    'CELSIA': 'CELSIA.CL',
    'CEMARGOS': 'CEMARGOS.CL',
}

# Pesos colombianos por 1 dólar
COP_RATE_SYMBOL = 'COP=X'


def is_colombian(yf_symbol: str) -> bool:
    """True si el símbolo de Yahoo cotiza en la BVC (precio en COP)."""
    return yf_symbol.endswith('.CL')


def cop_history_to_usd(hist, rates):
    """Convierte a USD un historial de Yahoo en COP.

    `rates` es la serie de cierres de COP=X. Cada día usa su tasa o, si falta, la del día hábil anterior.
    El volumen no cambia. Lanza ValueError si algún día no tiene tasa.
    """
    rates = rates.dropna()
    rates.index = _local_days(rates.index)
    rates = rates[~rates.index.duplicated(keep='last')].sort_index()
    day_rates = rates.reindex(_local_days(hist.index), method='ffill')
    if day_rates.isna().any() or (day_rates <= 0).any():
        raise ValueError("No COP/USD rate for some days of the history")
    usd = hist.copy()
    for col in ('Open', 'High', 'Low', 'Close'):
        usd[col] = hist[col].to_numpy() / day_rates.to_numpy()
    return usd, day_rates.to_numpy()


def _local_days(index):
    # Yahoo da BVC y COP=X en zonas horarias distintas: se comparan por fecha local
    return (index.tz_localize(None) if index.tz is not None else index).normalize()
