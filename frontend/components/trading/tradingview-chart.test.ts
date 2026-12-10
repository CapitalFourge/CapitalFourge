import { describe, expect, it } from 'vitest';
import { mapSymbolForTradingView } from './tradingview-chart';

describe('mapSymbolForTradingView (BVC)', () => {
  it.each([
    ['EC', 'BVC:ECOPETROL'],
    ['ECOPETROL', 'BVC:ECOPETROL'],
    ['AVAL', 'BVC:GRUPOAVAL'],
    ['PF', 'BVC:PFAVAL'],
    ['BANCOLOMBIA', 'BVC:CIBEST'],
    ['BANCO', 'BVC:CIBEST'],
    ['CEMARGOS', 'BVC:CEMARGOS'],
  ])('%s -> %s', (symbol, expected) => {
    expect(mapSymbolForTradingView(symbol)).toBe(expected);
  });
});
