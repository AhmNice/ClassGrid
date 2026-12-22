import type { AddressInfo } from "node:net";
import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma.js";
import { errorHandler } from "@/utils/errorHandler.js";
import AuthRouter from "../../route.js";

jest.mock("@/config/config.js", () => ({
  __esModule: true,
  default: {
    NODE_ENV: "test",
    ACCESS_TOKEN_NAME: "accessToken",
    REFRESH_TOKEN_NAME: "refreshToken",
    ACCESS_TOKEN_SECRET: "access-test-secret",
    REFRESH_TOKEN_SECRET: "refresh-test-secret",
    ACCESS_TOKEN_EXPIRATION: "15m",
    REFRESH_TOKEN_EXPIRATION: "7d",
    OTP_HMAC_SECRET: "otp-test-secret",
  },
}));

jest.mock("@/lib/prisma.js", () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    sessionToken: {
      create: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock("@/generated/prisma/client.js", () => ({
  Prisma: { PrismaClientKnownRequestError: class extends Error {} },
}));

type Session = { userId: string; sessionTokenId: string; revoked: boolean };
type Cookies = { access: string; refresh: string };
type Database = {
  user: { findUnique: jest.Mock; update: jest.Mock };
  sessionToken: {
    create: jest.Mock;
    findFirst: jest.Mock;
    updateMany: jest.Mock;
  };
  $transaction: jest.Mock;
};

const db = prisma as unknown as Database;
const password = "password-123";
const user = {
  id: "user-1",
  schoolId: "school-1",
  email: "user@example.com",
  passwordHash: bcrypt.hashSync(password, 4),
  firstName: "Test",
  lastName: "User",
  role: "ADMIN",
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function cookieHeader(cookies: Partial<Cookies>): string {
  return [
    cookies.access && `accessToken=${cookies.access}`,
    cookies.refresh && `refreshToken=${cookies.refresh}`,
  ]
    .filter(Boolean)
    .join("; ");
}

function cookiesFrom(response: Response): Cookies {
  const headers = response.headers.getSetCookie();
  const value = (name: string) => {
    const cookie = headers.find((header) => header.startsWith(`${name}=`));
    expect(cookie).toBeDefined();
    return cookie!.split(";")[0]!.slice(name.length + 1);
  };
  return { access: value("accessToken"), refresh: value("refreshToken") };
}

function expectCleared(response: Response, issued?: Response): void {
  const headers = response.headers.getSetCookie();
  for (const name of ["accessToken", "refreshToken"]) {
    const cookie = headers.find((header) => header.startsWith(`${name}=`));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(new RegExp(`^${name}=;`));
    expect(cookie).toMatch(/(?:^|;\s*)Path=\//i);
    expect(cookie).toMatch(/(?:^|;\s*)HttpOnly(?:;|$)/i);
    expect(cookie).toMatch(/(?:^|;\s*)SameSite=Lax(?:;|$)/i);
    const expires = /(?:^|;\s*)Expires=([^;]+)/i.exec(cookie!)?.[1];
    expect(expires).toBeDefined();
    expect(Date.parse(expires!)).toBeLessThan(Date.now());
    if (issued) {
      const original = issued.headers
        .getSetCookie()
        .find((header) => header.startsWith(`${name}=`));
      expect(original).toBeDefined();
      for (const attribute of [
        /Path=\/[^;]*/i,
        /HttpOnly/i,
        /SameSite=[^;]+/i,
        /(?:^|;\s*)Secure(?:;|$)/i,
      ]) {
        expect(attribute.test(cookie!)).toBe(attribute.test(original!));
      }
    }
  }
}

function expired(token: string, type: "access" | "refresh"): string {
  const payload = jwt.decode(token) as jwt.JwtPayload;
  const { iat: _iat, exp: _exp, ...claims } = payload;
  return jwt.sign(claims, `${type}-test-secret`, {
    algorithm: "HS256",
    expiresIn: -60,
  });
}

describe("POST /auth/logout HTTP integration", () => {
  const app = express();
  const sessions = new Map<string, Session>();
  let server: ReturnType<typeof app.listen>;
  let baseUrl: string;

  beforeAll(async () => {
    app.use(express.json());
    app.use(cookieParser());
    app.use("/auth", AuthRouter);
    app.use(errorHandler);
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/auth`;
  });

  beforeEach(() => {
    sessions.clear();
    db.user.findUnique.mockImplementation(
      async ({ where }: { where: { email?: string; id?: string } }) =>
        where.email === user.email || where.id === user.id ? user : null,
    );
    db.user.update.mockResolvedValue(user);
    db.sessionToken.create.mockImplementation(
      async ({ data }: { data: Omit<Session, "revoked"> }) => {
        const session = { ...data, revoked: false };
        sessions.set(`${data.userId}:${data.sessionTokenId}`, session);
        return session;
      },
    );
    db.sessionToken.findFirst.mockImplementation(
      async ({ where }: { where: Omit<Session, "revoked"> }) =>
        sessions.get(`${where.userId}:${where.sessionTokenId}`) ?? null,
    );
    db.sessionToken.updateMany.mockImplementation(
      async ({ where }: { where: Session }) => {
        const session = sessions.get(`${where.userId}:${where.sessionTokenId}`);
        if (!session || session.revoked) return { count: 0 };
        session.revoked = true;
        return { count: 1 };
      },
    );
    db.$transaction.mockImplementation(
      async (run: (tx: Database) => Promise<unknown>) => run(db),
    );
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  async function login(): Promise<{ response: Response; cookies: Cookies }> {
    const response = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: user.email, password }),
    });
    expect(response.status).toBe(200);
    return { response, cookies: cookiesFrom(response) };
  }

  function logout(cookies: Partial<Cookies> = {}): Promise<Response> {
    return fetch(`${baseUrl}/logout`, {
      method: "POST",
      headers: { cookie: cookieHeader(cookies) },
    });
  }

  function me(cookies: Partial<Cookies>): Promise<Response> {
    return fetch(`${baseUrl}/me`, {
      headers: { cookie: cookieHeader(cookies) },
    });
  }

  async function expectRevoked(cookies: Cookies): Promise<void> {
    expect((await me({ access: cookies.access })).status).toBe(401);
    expect((await me({ refresh: cookies.refresh })).status).toBe(401);
  }

  it("logs out a logged-in session, clears both cookies, and denies old access and refresh cookies", async () => {
    const { response: issued, cookies } = await login();
    expect((await me({ access: cookies.access })).status).toBe(200);
    const response = await logout(cookies);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true });
    expectCleared(response, issued);
    await expectRevoked(cookies);
  });

  it("logs out with only an access cookie", async () => {
    const { cookies } = await login();
    const response = await logout({ access: cookies.access });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(cookies);
  });

  it("logs out with only a refresh cookie without rotating the session", async () => {
    const { cookies } = await login();
    const response = await logout({ refresh: cookies.refresh });
    expect(response.status).toBe(200);
    expectCleared(response);
    expect(db.$transaction).not.toHaveBeenCalled();
    await expectRevoked(cookies);
  });

  it("revokes a session from expired, correctly signed cookies", async () => {
    const { cookies } = await login();
    const response = await logout({
      access: expired(cookies.access, "access"),
      refresh: expired(cookies.refresh, "refresh"),
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    expect(db.$transaction).not.toHaveBeenCalled();
    await expectRevoked(cookies);
  });

  it("revokes an expired access cookie without a refresh cookie", async () => {
    const { cookies } = await login();
    const response = await logout({
      access: expired(cookies.access, "access"),
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(cookies);
  });

  it("revokes an expired refresh cookie without an access cookie", async () => {
    const { cookies } = await login();
    const response = await logout({
      refresh: expired(cookies.refresh, "refresh"),
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(cookies);
  });

  it("clears cookies when none were supplied", async () => {
    const response = await logout();
    expect(response.status).toBe(200);
    expectCleared(response);
    expect(db.sessionToken.updateMany).not.toHaveBeenCalled();
  });

  it("is idempotent for missing and already revoked cookies", async () => {
    const { cookies } = await login();
    expect((await logout(cookies)).status).toBe(200);
    const repeated = await logout(cookies);
    expect(repeated.status).toBe(200);
    expectCleared(repeated);
    const empty = await logout();
    expect(empty.status).toBe(200);
    expectCleared(empty);
    await expectRevoked(cookies);
  });

  it("revokes both sessions when access and refresh cookies belong to different logins", async () => {
    const first = (await login()).cookies;
    const second = (await login()).cookies;
    const response = await logout({
      access: first.access,
      refresh: second.refresh,
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(first);
    await expectRevoked(second);
  });

  it("ignores an invalid access cookie and still revokes a valid refresh session", async () => {
    const { cookies } = await login();
    const response = await logout({
      access: "not-a-jwt",
      refresh: cookies.refresh,
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(cookies);
  });

  it("ignores an invalid refresh cookie and still revokes a valid access session", async () => {
    const { cookies } = await login();
    const response = await logout({
      access: cookies.access,
      refresh: "not-a-jwt",
    });
    expect(response.status).toBe(200);
    expectCleared(response);
    await expectRevoked(cookies);
  });

  it("does not revoke a session referenced by a forged or wrong-type token", async () => {
    const { cookies } = await login();
    const payload = jwt.decode(cookies.access) as jwt.JwtPayload;
    const forged = jwt.sign(payload, "wrong-secret", { algorithm: "HS256" });
    const wrongType = jwt.sign(
      { ...payload, tokenType: "refresh" },
      "access-test-secret",
      { algorithm: "HS256" },
    );
    for (const access of [forged, wrongType]) {
      const response = await logout({ access });
      expect(response.status).toBe(200);
      expectCleared(response);
      expect((await me({ access: cookies.access })).status).toBe(200);
    }
    expect(db.sessionToken.updateMany).not.toHaveBeenCalled();
  });

  it("does not trust a forged refresh cookie", async () => {
    const { cookies } = await login();
    const payload = jwt.decode(cookies.refresh) as jwt.JwtPayload;
    const forged = jwt.sign(payload, "wrong-secret", { algorithm: "HS256" });
    const response = await logout({ refresh: forged });
    expect(response.status).toBe(200);
    expectCleared(response);
    expect(db.sessionToken.updateMany).not.toHaveBeenCalled();
    expect((await me({ access: cookies.access })).status).toBe(200);
  });

  it("clears both cookies and reports a persistence failure instead of success", async () => {
    const { cookies } = await login();
    db.sessionToken.updateMany.mockRejectedValueOnce(
      new Error("revocation failed"),
    );
    const response = await logout(cookies);
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ success: false });
    expectCleared(response);
  });

  it("still attempts to revoke the other session when one revocation fails", async () => {
    const first = (await login()).cookies;
    const second = (await login()).cookies;
    db.sessionToken.updateMany.mockRejectedValueOnce(
      new Error("revocation failed"),
    );
    const response = await logout({
      access: first.access,
      refresh: second.refresh,
    });
    expect(response.status).toBe(500);
    expectCleared(response);
    expect(db.sessionToken.updateMany).toHaveBeenCalledTimes(2);
    await expectRevoked(second);
    expect((await me({ access: first.access })).status).toBe(200);
  });
});
