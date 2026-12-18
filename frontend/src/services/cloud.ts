import type { Session, Transport } from "./client";
import { Rejection } from "./client";
export type PublicConfig = {
  apiBaseUrl: string;
  region: string;
  issuer: string;
  clientId: string;
  authDomain: string;
  callbackUrl: string;
  logoutUrl: string;
  scope: string;
  initialShift: string;
};
export async function connect(): Promise<Transport> {
  const res = await fetch("/public-config.json", {
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) throw Error("Missing public settings");
  const config: PublicConfig = await res.json();
  const url = new URL(config.apiBaseUrl);
  if (
    location.protocol !== "https:" ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !url.pathname.endsWith("/v1") ||
    new URL(config.callbackUrl).origin !== location.origin ||
    new URL(config.logoutUrl).origin !== location.origin ||
    new URL(config.issuer).protocol !== "https:" ||
    !config.clientId
  )
    throw Error("Invalid public settings");
  const path = "/auth-adapter.js";
  const adapter = await import(/* @vite-ignore */ path);
  const session: Session = await adapter.createSession(config);
  return {
    base: config.apiBaseUrl,
    local: false,
    session,
    async headers() {
      const token = await session.getAccessToken();
      if (!token) throw new Rejection(401, "AUTH", "Sign in again");
      return { Authorization: "Bearer " + token };
    },
  };
}
