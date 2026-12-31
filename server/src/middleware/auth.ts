import type { NextFunction, Request, Response } from "express";
import type { ApiError } from "@epl/shared";
import { trace } from "@opentelemetry/api";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { env } from "../config/env";

/** What requireAuth leaves on res.locals. Combine it with Validated<...> in a controller. */
export type Authenticated = { user: { id: string } };

const issuer = `${env.SUPABASE_URL}/auth/v1`;

// Supabase's public keys. Fetched on the first request, then cached.
const publicKeys = createRemoteJWKSet(
  new URL(`${issuer}/.well-known/jwks.json`),
);

// Supabase names the cookie after the project: sb-<project ref>-auth-token
const projectRef = new URL(env.SUPABASE_URL).hostname.split(".")[0];
const COOKIE_NAME = `sb-${projectRef}-auth-token`;
const BASE64_PREFIX = "base64-";

function parseCookies(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  for (const pair of (header ?? "").split(";")) {
    const separator = pair.indexOf("=");
    if (separator === -1) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    cookies.set(name, value);
  }
  return cookies;
}

// A long session is split over several cookies: <name>.0, <name>.1, ...
function readSessionCookie(cookies: Map<string, string>): string | null {
  const whole = cookies.get(COOKIE_NAME);
  if (whole) return whole;

  let joined = "";
  for (let i = 0; cookies.has(`${COOKIE_NAME}.${i}`); i++) {
    joined += cookies.get(`${COOKIE_NAME}.${i}`);
  }
  return joined || null;
}

function getAccessToken(req: Request): string | null {
  const value = readSessionCookie(parseCookies(req.headers.cookie));
  if (!value?.startsWith(BASE64_PREFIX)) return null;

  try {
    const encoded = value.slice(BASE64_PREFIX.length);
    const session = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );
    if (typeof session?.access_token !== "string") return null;
    return session.access_token;
  } catch {
    return null; // not a session we understand, so treat it as signed out
  }
}

// Browsers always send Origin on requests that change data. Only our own site may make them.
function isTrustedOrigin(req: Request): boolean {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const origin = req.headers.origin;
  return origin !== undefined && env.FRONTEND_URL.includes(origin);
}

// True if the token itself is bad, false if we couldn't reach Supabase to check it
function isTokenError(error: unknown): boolean {
  return (
    error instanceof errors.JWTExpired ||
    error instanceof errors.JWTClaimValidationFailed ||
    error instanceof errors.JWTInvalid ||
    error instanceof errors.JWSInvalid ||
    error instanceof errors.JWSSignatureVerificationFailed ||
    error instanceof errors.JWKSNoMatchingKey ||
    error instanceof errors.JOSEAlgNotAllowed
  );
}

/** Rejects the request unless it carries a valid login. Sets res.locals.user. */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isTrustedOrigin(req)) {
    const body: ApiError = { error: "Request not allowed from this site" };
    res.status(403).json(body);
    return;
  }

  const signedOut: ApiError = { error: "Sign in to continue" };
  const token = getAccessToken(req);
  if (!token) {
    res.status(401).json(signedOut);
    return;
  }

  try {
    const { payload } = await jwtVerify(token, publicKeys, {
      issuer,
      audience: "authenticated",
      algorithms: ["ES256"],
      requiredClaims: ["sub", "exp"],
    });

    res.locals.user = { id: payload.sub };
    trace.getActiveSpan()?.setAttribute("user.id", payload.sub!);
  } catch (error) {
    if (isTokenError(error)) {
      res.status(401).json(signedOut);
      return;
    }
    next(error); // a problem on our side: logged, and answered with a 500
    return;
  }

  next();
}
