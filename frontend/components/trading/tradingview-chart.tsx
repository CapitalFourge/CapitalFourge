"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef } from 'react';

interface TradingViewChartProps {
  symbol: string;
  interval?: string;
  width?: number | string;
  height?: number | string;
  indicators?: string[];
}

export function mapSymbolForTradingView(symbol: string): string {
  const upperSymbol = symbol.toUpperCase();
  
  // Colombian stocks - BVC exchange (Bolsa de Valores de Colombia)
  if (upperSymbol === "EC" || upperSymbol === "ECOPETROL") return "BVC:ECOPETROL";
  if (upperSymbol === "AVAL") return "BVC:GRUPOAVAL";
  if (upperSymbol === "BANCOLOMBIA" || upperSymbol === "BANCO") return "BVC:CIBEST";
  if (upperSymbol === "PF") return "BVC:PFAVAL";
  if (upperSymbol === "CEMARGOS") return "BVC:CEMARGOS";
  if (upperSymbol === "CIBEST") return "BVC:CIBEST";
  if (upperSymbol === "ISA") return "BVC:ISA";
  if (upperSymbol === "ETB") return "BVC:ETB";
  if (upperSymbol === "BOGOTA") return "BVC:BOGOTA";
  if (upperSymbol === "CELSIA") return "BVC:CELSIA";
  
  // Crypto pairs - TradingView format for price charts
  if (upperSymbol.endsWith("-USD") && !upperSymbol.includes("=")) {
    const base = upperSymbol.replace("-USD", "");
    // Map common symbols to correct TradingView format
    const cryptoMap: Record<string, string> = {
      'DOGE': 'BINANCE:DOGEUSDT',
      'BTC': 'BINANCE:BTCUSDT',
      'ETH': 'BINANCE:ETHUSDT',
      'SOL': 'BINANCE:SOLUSDT',
      'ADA': 'BINANCE:ADAUSDT',
      'DOT': 'BINANCE:DOTUSDT',
      'XRP': 'BINANCE:XRPUSDT',
      'MATIC': 'BINANCE:MATICUSDT',
      'LINK': 'BINANCE:LINKUSDT',
      'AVAX': 'BINANCE:AVAXUSDT',
    };
    if (cryptoMap[base]) {
      return cryptoMap[base];
    }
    // Default format for other cryptos
    return `BINANCE:${base}USDT`;
  }
  
  // Forex pairs
  if (upperSymbol.endsWith("=X")) {
    return `FX_IDC:${upperSymbol}`;
  }
  
  // Commodities (TVC prefix for Yahoo Finance commodities)
  if (upperSymbol.endsWith("=F")) {
    return `TVC:${upperSymbol.replace("=F", "")}`;
  }
  
  // Standard US stocks - add exchange prefix for TradingView
  // Common NASDAQ stocks
  const nasdaqStocks = ['AAPL', 'MSFT', 'GOOGL', 'GOOG', 'AMZN', 'TSLA', 'NVDA', 'META', 'NFLX', 'ADBE', 'INTC', 'AMD', 'CSCO', 'PYPL', 'AVGO', 'COST', 'PEP', 'TMUS', 'QCOM', 'TXN', 'INTU', 'AMAT', 'SBUX', 'AMGN', 'GILD', 'MDLZ', 'ADP', 'BKNG', 'REGN', 'ISRG', 'VRTX', 'CSX', 'ATVI', 'MU', 'LRCX', 'KLAC', 'SNPS', 'CDNS', 'MCHP', 'ADI', 'KDP', 'EXC', 'MELI', 'WDAY', 'MRVL', 'FTNT', 'PANW', 'CDW', 'CRWD', 'ZS', 'OKTA', 'TEAM', 'DDOG', 'NET', 'SNOW', 'PLTR', 'COIN', 'HOOD', 'RBLX', 'U', 'PATH', 'ASAN', 'ZM', 'DOCU', 'TWLO', 'ROKU', 'PINS', 'SNAP', 'SPOT', 'SHOP', 'SQ', 'PYPL', 'UBER', 'LYFT', 'DASH', 'ABNB', 'COIN', 'RIVN', 'LCID', 'NIO', 'XPEV', 'LI', 'FUTU', 'TIGR', 'BILI', 'JD', 'PDD', 'BABA', 'NTES', 'BIDU', 'TME', 'VIPS', 'MOMO', 'WB', 'SINA', 'RENN', 'CYOU', 'GAME', 'SOHU', 'YY', 'HUYA', 'DOYU', 'IQ', 'BZ', 'EDU', 'TAL', 'QD', 'FINV', 'YRD', 'LX', 'AIH', 'JFU', 'JMIA', 'AFRM', 'UPST', 'SOFI', 'ROOT', 'LMND', 'HIMS', 'HIMX', 'BEKE', 'KE', 'ZH', 'TAL', 'EDU', 'TAL', 'TAL'];
  if (nasdaqStocks.includes(upperSymbol)) {
    return `NASDAQ:${upperSymbol}`;
  }
  
  // Common NYSE stocks
  const nyseStocks = ['JPM', 'BAC', 'WFC', 'C', 'GS', 'MS', 'V', 'MA', 'BRK-B', 'BRK.A', 'UNH', 'JNJ', 'PFE', 'MRK', 'ABBV', 'TMO', 'DHR', 'BMY', 'AMGN', 'GILD', 'CVX', 'XOM', 'COP', 'EOG', 'SLB', 'PSX', 'VLO', 'MPC', 'OXY', 'DVN', 'FANG', 'MRO', 'APA', 'HES', 'OKE', 'WMB', 'ET', 'EPD', 'MMP', 'PAA', 'BIP', 'BEP', 'NEE', 'DUK', 'SO', 'D', 'AEP', 'EXC', 'PEG', 'ED', 'FE', 'EIX', 'CMS', 'WEC', 'ES', 'AWK', 'ATO', 'CNP', 'NI', 'PNW', 'PPL', 'AGR', 'LNT', 'CMS', 'CNP', 'NI', 'PNW', 'PPL', 'AGR', 'LNT'];
  if (nyseStocks.includes(upperSymbol)) {
    return `NYSE:${upperSymbol}`;
  }
  
  // Default: return as-is (TradingView will try to resolve)
  return upperSymbol;
}

export function TradingViewChart({
  symbol,
  interval = '1D',
  width = '100%',
  height = 400,
  indicators = [],
}: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetInstanceRef = useRef<any | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Set container ID based on symbol
    const containerId = `tradingview-chart-${symbol}`;
    container.id = containerId;

    // Clean up previous widget (cleanup from previous render)
    if (widgetInstanceRef.current) {
      try {
        widgetInstanceRef.current.remove();
      } catch {}
      widgetInstanceRef.current = null;
    }

    // Load TradingView script if needed
    const loadScript = (): Promise<void> => {
      return new Promise((resolve) => {
        if ((window as any).__TV_LOADED && (window as any).TradingView) {
          resolve();
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/tv.js';
        script.async = true;
        script.onload = () => {
          (window as any).__TV_LOADED = true;
          resolve();
        };
        document.head.appendChild(script);
      });
    };

// Initialize widget
     const init = async () => {
       await loadScript();
       const tradingView = (window as any).TradingView;
       const tvSymbol = mapSymbolForTradingView(symbol);
       
       // Map indicators to TradingView study names
       const studyMap: Record<string, string> = {
         'sma': 'MASimple@tv-basicstudies',
         'ema': 'MAExp@tv-basicstudies',
         'rsi': 'RSI@tv-basicstudies',
         'wma': 'MAWeighted@tv-basicstudies',
         'roc': 'ROC@tv-basicstudies',
         'macd': 'MACD@tv-basicstudies',
         'bollinger': 'BB@tv-basicstudies',
         'stochastic': 'Stochastic@tv-basicstudies',
         'obv': 'OBV@tv-basicstudies',
       };
       
       const studies = indicators.map(id => studyMap[id]).filter(Boolean);

       widgetInstanceRef.current = new tradingView.widget({
         container_id: containerId,
         width,
         height,
         symbol: tvSymbol,
         interval,
         timezone: 'Etc/UTC',
         theme: 'dark',
         style: '1',
         locale: 'en',
         toolbar_bg: '#f1f3f6',
         enable_publishing: false,
         hide_side_toolbar: false,
         allow_symbol_change: true,
         studies,
       });
     };

     void init();

    return () => {
      if (widgetInstanceRef.current) {
        try {
          widgetInstanceRef.current.remove();
        } catch {}
        widgetInstanceRef.current = null;
      }
    };
  }, [symbol, interval, width, height, indicators]);

  useEffect(() => {
    if (widgetInstanceRef.current?.setStudies) {
      try {
        // TradingView study names mapping
        const studyMap: Record<string, string> = {
          'sma': 'MASimple@tv-basicstudies',
          'ema': 'MAExp@tv-basicstudies',
          'rsi': 'RSI@tv-basicstudies',
          'wma': 'MAWeighted@tv-basicstudies',
          'roc': 'ROC@tv-basicstudies',
          'macd': 'MACD@tv-basicstudies',
          'bollinger': 'BB@tv-basicstudies',
          'stochastic': 'Stochastic@tv-basicstudies',
          'obv': 'OBV@tv-basicstudies',
        };
        
        const studies = indicators.map(id => studyMap[id]).filter(Boolean);
        widgetInstanceRef.current.setStudies(studies);
      } catch (e) {
        console.warn('Failed to set studies on TradingView:', e);
      }
    }
  }, [indicators]);

  return <div ref={containerRef} style={{ width, height }} />;
}