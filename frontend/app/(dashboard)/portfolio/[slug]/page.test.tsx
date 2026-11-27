import { render, screen } from '@testing-library/react';
import { MockedProvider, MockedResponse } from '@apollo/client/testing';
import { gql } from '@apollo/client';
import { describe, it, expect } from 'vitest';

import PortfolioDetailPage from '@/app/(dashboard)/portfolio/[slug]/page';

const PORTFOLIO_DETAIL_QUERY = gql`
  query GetPortfolioDetail($slug: String!) {
    me {
      id
      username
      cashBalance
      lockedBalance
    }
    portfolioBySlug(slug: $slug) {
      id
      name
      description
      performance
      isPublic
      shareSlug
      userId
      allocatedCash
      lockedCash
      totalAssigned
      totalWithdrawn
      totalValue
      positions {
        id
        symbol
        quantity
        currentPrice
        averagePurchasePrice
      }
      transactions {
        id
        symbol
        type
        quantity
        price
        totalAmount
        timestamp
        totalValue
      }
    }
  }
`;

const mockResponse: MockedResponse = {
  request: {
    query: PORTFOLIO_DETAIL_QUERY,
    variables: { slug: 'Test Portfolio' },
  },
  result: {
    data: {
      me: {
        __typename: 'User',
        id: 'user-1',
        username: 'testuser',
        cashBalance: 5000,
        lockedBalance: 500,
      },
      portfolioBySlug: {
        __typename: 'Portfolio',
        id: 'portfolio-1',
        name: 'Cartera de prueba',
        description: 'Estrategia de prueba',
        performance: 10.5,
        isPublic: false,
        shareSlug: 'Test Portfolio',
        userId: 'user-1',
        allocatedCash: 700,
        lockedCash: 0,
        totalAssigned: 1000,
        totalWithdrawn: 0,
        totalValue: 1050,
        positions: [
          {
            __typename: 'Position',
            id: 'position-1',
            symbol: 'AAPL',
            quantity: 2,
            currentPrice: 175,
            averagePurchasePrice: 150,
          },
        ],
        transactions: [
          {
            __typename: 'Transaction',
            id: 'transaction-1',
            symbol: 'AAPL',
            type: 'BUY',
            quantity: 2,
            price: 150,
            totalAmount: 300,
            timestamp: '2026-09-15T10:00:00Z',
            totalValue: 1000,
          },
        ],
      },
    },
  },
};

describe('PortfolioDetailPage', () => {
  it('renders the portfolioBySlug response for the authenticated owner', async () => {
    render(
      <MockedProvider mocks={[mockResponse]} addTypename={false}>
        <PortfolioDetailPage />
      </MockedProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Cartera de prueba' })).toBeInTheDocument();
    expect(screen.getByText('Estrategia de prueba')).toBeInTheDocument();
    expect(screen.getByText('Últimos movimientos')).toBeInTheDocument();
    // Una vez en la tabla de posiciones y otra en la de movimientos.
    expect(screen.getAllByText('AAPL').length).toBeGreaterThanOrEqual(2);
    // Resultado = valor total (1.050) − aportado neto (1.000).
    expect(screen.getByText('Resultado').closest('.panel')).toHaveTextContent(/\+US\$\s?50,00/);
    // El efectivo disponible es allocatedCash (no se resta dos veces lo reservado).
    expect(screen.getByText('Efectivo disponible').closest('.panel')).toHaveTextContent(/700,00/);
    // El propietario puede hacer público un portafolio privado.
    expect(screen.getByText('Hacer público')).toBeInTheDocument();
  });
});
