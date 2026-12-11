import { afterEach, describe, expect, it, vi } from "vitest";
import { getGraphQLUri } from "./apollo-client";

describe("getGraphQLUri", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("en el navegador usa NEXT_PUBLIC_API_BASE_URL local", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://localhost:10000");
    expect(getGraphQLUri()).toBe("http://localhost:10000/graphql");
  });

  it("en el navegador usa NEXT_PUBLIC_API_BASE_URL de producción", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.capitalfourge.com");
    expect(getGraphQLUri()).toBe("https://api.capitalfourge.com/graphql");
  });

  it("en el navegador sin variable usa producción", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined);
    expect(getGraphQLUri()).toBe("https://api.capitalfourge.com/graphql");
  });

  it("en el servidor sin variable usa localhost", () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined);
    expect(getGraphQLUri()).toBe("http://localhost:10000/graphql");
  });

  it("en el servidor con variable la usa", () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://backend:10000");
    expect(getGraphQLUri()).toBe("http://backend:10000/graphql");
  });
});
