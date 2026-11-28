import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MockedProvider, MockedResponse } from '@apollo/client/testing';
import { gql } from '@apollo/client';

import DashboardPage from '@/app/(dashboard)/dashboard/page';

// Copias exactas de las queries de la página (MockedProvider compara el documento).
const DASHBOARD_QUERY = gql`
  query GetDashboardData {
    me {
      id
      username
      cashBalance
      lockedBalance
    }
    portfolios {
      id
      name
      performance
      shareSlug
      allocatedCash
      lockedCash
      totalAssigned
      totalWithdrawn
      totalValue
      positions {
        id
        symbol
        quantity
        averagePurchasePrice
        currentPrice
      }
    }
    leaderboard {
      id
      name
      performance
      shareSlug
      positions {
        id
        symbol
      }
    }
  }
`;

const TRANSACTIONS_QUERY = gql`
  query GetTransactions {
    transactions {
      content {
        id
        symbol
        type
        quantity
        price
        totalAmount
        totalValue
        timestamp
        portfolioName
      }
    }
  }
`;

const ASSET_MOVERS_QUERY = gql`
  query GetAssetMovers($sort: String!, $limit: Int!) {
    assetMovers(sort: $sort, limit: $limit) {
      topGainers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      topLosers {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
      mostTraded {
        symbol
        name
        price
        changePercent
        changeValue
        volume
      }
    }
  }
`;

const mockMe = { __typename: 'User', id: 'user-1', username: 'testuser', cashBalance: 5000, lockedBalance: 500 };

// 10 AAPL compradas a 150, hoy a 165 => valor 1.650, ganancia no realizada +150.
const mockPortfolios = [
  {
    __typename: 'Portfolio',
    id: 'portfolio-1',
    name: 'Test Portfolio',
    performance: 10.5,
    shareSlug: 'test-portfolio-12345678',
    allocatedCash: 1000,
    lockedCash: 0,
    totalAssigned: 2500,
    totalWithdrawn: 0,
    totalValue: 2650,
    positions: [{ __typename: 'Position', id: 'position-1', symbol: 'AAPL', quantity: 10, averagePurchasePrice: 150, currentPrice: 165 }],
  },
];

const mockLeaderboard = [
  {
    __typename: 'Portfolio',
    id: 'leaderboard-1',
    name: 'Top Portfolio',
    performance: 25.5,
    shareSlug: 'top-portfolio-abc',
    positions: [
      { __typename: 'Position', id: 'pos-1', symbol: 'AAPL' },
      { __typename: 'Position', id: 'pos-2', symbol: 'MSFT' },
    ],
  },
];

const mockAssetMovers = {
  __typename: 'AssetMovers',
  topGainers: [{ __typename: 'AssetMover', symbol: 'TSLA', name: 'Tesla Inc', price: 250, changePercent: 5.2, changeValue: 12.5, volume: 1000000 }],
  topLosers: [],
  mostTraded: [],
};

function createMocks(overrides: { portfolios?: typeof mockPortfolios; dashboardError?: Error } = {}): MockedResponse[] {
  return [
    {
      request: { query: DASHBOARD_QUERY },
      ...(overrides.dashboardError
        ? { error: overrides.dashboardError }
        : { result: { data: { me: mockMe, portfolios: overrides.portfolios ?? mockPortfolios, leaderboard: mockLeaderboard } } }),
    },
    {
      request: { query: TRANSACTIONS_QUERY },
      result: { data: { transactions: { __typename: 'TransactionPage', content: [] } } },
    },
    {
      request: { query: ASSET_MOVERS_QUERY, variables: { sort: 'volatile', limit: 20 } },
      result: { data: { assetMovers: mockAssetMovers } },
    },
  ];
}

function renderPage(mocks = createMocks()) {
  return render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <DashboardPage />
    </MockedProvider>
  );
}

const kpi = (label: string) => screen.getByText(label).closest('.panel') as HTMLElement;

describe('DashboardPage', () => {
  it('muestra el saludo y los cuatro indicadores', async () => {
    renderPage();
    expect(await screen.findByText(/testuser/)).toBeInTheDocument();
    for (const label of ['Patrimonio total', 'Ganancia no realizada', 'Valor en posiciones', 'Efectivo disponible']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('calcula el patrimonio como billetera + retenido + efectivo en portafolios + posiciones', async () => {
    renderPage();
    await screen.findByText(/testuser/);
    // 5.000 + 500 + 1.000 + 10 × 165 = 8.150
    expect(kpi('Patrimonio total')).toHaveTextContent(/8\.150,00/);
  });

  it('calcula la ganancia no realizada a partir del precio medio', async () => {
    renderPage();
    await screen.findByText(/testuser/);
    expect(kpi('Ganancia no realizada')).toHaveTextContent(/\+US\$\s?150,00/);
    expect(kpi('Ganancia no realizada')).toHaveTextContent('+10.00%');
  });

  it('lista las posiciones agregadas y los portafolios', async () => {
    renderPage();
    await screen.findByText('Posiciones principales');
    const table = screen.getByRole('table');
    expect(within(table).getByText('AAPL')).toBeInTheDocument();
    expect(screen.getAllByText('Test Portfolio').length).toBeGreaterThan(0);
    expect(screen.getByText('+10.50%')).toBeInTheDocument();
  });

  it('muestra los movimientos del mercado con su variación', async () => {
    renderPage();
    expect(await screen.findByText('TSLA')).toBeInTheDocument();
    expect(screen.getByText('+5.20%')).toBeInTheDocument();
    for (const tab of ['Suben', 'Bajan', 'Más negociados']) {
      expect(screen.getByRole('tab', { name: tab })).toBeInTheDocument();
    }
  });

  it('muestra el ranking público', async () => {
    renderPage();
    expect(await screen.findByText('Top Portfolio')).toBeInTheDocument();
    expect(screen.getByText('+25.50%')).toBeInTheDocument();
  });

  it('ofrece crear un portafolio cuando no hay ninguno', async () => {
    renderPage(createMocks({ portfolios: [] }));
    expect(await screen.findByText('Crear portafolio')).toBeInTheDocument();
    expect(screen.getByText('Todavía no tienes posiciones abiertas.')).toBeInTheDocument();
  });

  it('muestra los botones de recargar y retirar', async () => {
    renderPage();
    await screen.findByText(/testuser/);
    // El diálogo de efectivo incluye sus propias pestañas con el mismo texto.
    expect(screen.getAllByText('Recargar').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Retirar').length).toBeGreaterThan(0);
  });

  it('muestra el error si la query falla', async () => {
    renderPage(createMocks({ dashboardError: new Error('Network error') }));
    expect(await screen.findByText('No fue posible cargar el resumen')).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();
  });
});
