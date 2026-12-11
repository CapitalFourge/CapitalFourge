"use client";

import { useMemo } from "react";
import { ApolloClient, ApolloLink, InMemoryCache, Observable, createHttpLink, TypePolicies } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { setAuthCookie } from "@/lib/auth-cookie";
import { isDemoMode, loadMocks } from "@/lib/mocks/flags";

export const getGraphQLUri = () => {
  if (typeof window !== "undefined" && !process.env.NEXT_PUBLIC_API_BASE_URL) {
    return "https://api.capitalfourge.com/graphql";
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL
    ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/graphql`
    : "http://localhost:10000/graphql";
};

const httpLink = createHttpLink({
  uri: getGraphQLUri(),
  credentials: "include",
});

const authLink = setContext((_, { headers }) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  if (token) {
    setAuthCookie(token);
  }
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : "",
    },
  };
});

export const typePolicies: TypePolicies = {
  Query: {
    fields: {
      me: {
        merge: false,
      },
      portfolios: {
        merge(existing = [], incoming) {
          return incoming;
        },
      },
      assetMovers: {
        merge(existing, incoming) {
          return incoming;
        },
      },
    },
  },
  User: {
    keyFields: ["id"],
    fields: {
      cashBalance: {
        merge: false,
      },
      lockedBalance: {
        merge: false,
      },
    },
  },
  Portfolio: {
    keyFields: ["id"],
    fields: {
      positions: {
        merge(existing = [], incoming) {
          return incoming;
        },
      },
      performance: {
        merge: false,
      },
    },
  },
  Position: {
    keyFields: ["id", "symbol"],
    fields: {
      currentPrice: {
        merge: false,
      },
    },
  },
};

/** Link del modo demo: descarga los mocks en la primera operación (no pesan en producción). */
function lazyMockLink() {
  let link: Promise<ApolloLink> | null = null;
  return new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        let sub: { unsubscribe(): void } | undefined;
        let closed = false;
        (link ??= loadMocks().then((m) => m.createMockLink()))
          .then((l) => {
            if (!closed) sub = l.request(operation)?.subscribe(observer);
          })
          .catch((e) => observer.error(e));
        return () => {
          closed = true;
          sub?.unsubscribe();
        };
      })
  );
}

export function makeClient() {
  return new ApolloClient({
    link: isDemoMode() ? lazyMockLink() : authLink.concat(httpLink),
    cache: new InMemoryCache({
      typePolicies,
    }),
    ssrMode: typeof window === "undefined",
  });
}