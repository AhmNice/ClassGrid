import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

class MemoryStorage {
  values = new Map();
  getItem(key) {
    return this.values.get(key) ?? null;
  }
  setItem(key, value) {
    this.values.set(key, String(value));
  }
  removeItem(key) {
    this.values.delete(key);
  }
  clear() {
    this.values.clear();
  }
}

const navigation = [];
globalThis.localStorage = new MemoryStorage();
globalThis.sessionStorage = new MemoryStorage();
let server;
let api;
let useAuthStore;
let marker;
let ProtectedRoute;
let handleLogoutStorage;
const user = { id: "user-1", schoolId: "school-1", role: "ADMIN" };

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("..", import.meta.url)),
    configFile: false,
    server: { middlewareMode: true },
    appType: "custom",
  });
  ({ default: api } = await server.ssrLoadModule("/src/lib/axios.ts"));
  ({ useAuthStore } = await server.ssrLoadModule("/src/store/auth.store.ts"));
  ({ LOGOUT_MARKER: marker } = await server.ssrLoadModule(
    "/src/lib/localSession.ts",
  ));
  globalThis.window = {
    localStorage,
    sessionStorage,
    location: {
      pathname: "/overview",
      replace: (path) => navigation.push(path),
    },
  };
  globalThis.document = { documentElement: { classList: { toggle() {} } } };
  ({ default: ProtectedRoute } = await server.ssrLoadModule(
    "/src/hooks/Protected.tsx",
  ));
  ({ handleLogoutStorage } = await server.ssrLoadModule(
    "/src/lib/crossTabSession.ts",
  ));
});

after(async () => {
  await server?.close();
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  navigation.length = 0;
  useAuthStore.getState().reset();
  useAuthStore.setState({
    user,
    isAuthenticated: true,
    isAuthenticating: false,
  });
});

const response = (config, data = { success: true }) => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config,
});

test("logout immediately clears auth and cache and blocks session restoration", async () => {
  localStorage.setItem("accessToken", "old-token");
  localStorage.setItem("activeTimetableGenerationId", "old-job");
  localStorage.setItem("timetable-offline-draft:1", "unsaved");
  localStorage.setItem("classgrid-theme", "dark");
  sessionStorage.setItem("redirect_to", "/overview");
  let finishLogout;
  let requests = 0;
  api.defaults.adapter = (config) => {
    requests += 1;
    assert.equal(config.url, "/auth/logout");
    assert.equal(config.withCredentials, true);
    assert.equal(config.headers.Authorization, undefined);
    return new Promise((resolve) => {
      finishLogout = () => resolve(response(config));
    });
  };

  const pending = useAuthStore.getState().logout();
  assert.equal(useAuthStore.getState().user, null);
  assert.equal(useAuthStore.getState().isAuthenticated, false);
  assert.ok(localStorage.getItem(marker));
  assert.equal(localStorage.getItem("accessToken"), null);
  assert.equal(localStorage.getItem("activeTimetableGenerationId"), null);
  assert.equal(localStorage.getItem("timetable-offline-draft:1"), "unsaved");
  assert.equal(localStorage.getItem("classgrid-theme"), "dark");
  assert.equal(sessionStorage.getItem("redirect_to"), null);
  await useAuthStore.getState().authenticate();
  assert.equal(useAuthStore.getState().isAuthenticating, true);

  finishLogout();
  await pending;
  assert.deepEqual(navigation, ["/auth/login"]);
  await useAuthStore.getState().authenticate();
  assert.equal(requests, 1);
  assert.equal(useAuthStore.getState().user, null);
});

test("unconfirmed logout stays locally signed out until a new login", async () => {
  api.defaults.adapter = async (config) => {
    if (config.url === "/auth/logout") throw new Error("offline");
    assert.equal(config.url, "/auth/login");
    return response(config, { success: true, data: user });
  };
  await useAuthStore.getState().logout();
  assert.equal(useAuthStore.getState().user, null);
  assert.ok(localStorage.getItem(marker));
  assert.deepEqual(navigation, ["/auth/login?logout=unconfirmed"]);
  await useAuthStore.getState().authenticate();
  assert.equal(useAuthStore.getState().user, null);
  const result = await useAuthStore
    .getState()
    .login({ email: "a@b.test", password: "password" });
  assert.equal(result.success, true);
  assert.equal(localStorage.getItem(marker), null);
  assert.deepEqual(useAuthStore.getState().user, user);
});

test("an earlier authentication response cannot restore state after logout", async () => {
  let finishAuth;
  let authSignal;
  api.defaults.adapter = (config) => {
    if (config.url === "/auth/me") {
      authSignal = config.signal;
      return new Promise((resolve) => {
        finishAuth = () =>
          resolve(response(config, { success: true, data: user }));
      });
    }
    return Promise.resolve(response(config));
  };
  const authenticating = useAuthStore.getState().authenticate();
  await useAuthStore.getState().logout();
  assert.equal(authSignal.aborted, true);
  finishAuth();
  await authenticating;
  assert.equal(useAuthStore.getState().user, null);
  assert.equal(useAuthStore.getState().isAuthenticated, false);
});

test("protected content cannot render after logout", async () => {
  const useSyncExternalStore = React.useSyncExternalStore;
  React.useSyncExternalStore = (subscribe, snapshot) =>
    useSyncExternalStore(subscribe, snapshot, snapshot);
  const render = () =>
    renderToString(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/overview"] },
        React.createElement(
          ProtectedRoute,
          null,
          React.createElement("p", null, "Private data"),
        ),
      ),
    );
  try {
    assert.match(render(), /Private data/);
    api.defaults.adapter = async (config) => response(config);
    await useAuthStore.getState().logout();
    assert.doesNotMatch(render(), /Private data/);
    await useAuthStore.getState().authenticate();
    assert.doesNotMatch(render(), /Private data/);
    assert.equal(sessionStorage.getItem("redirect_to"), "/overview");
  } finally {
    React.useSyncExternalStore = useSyncExternalStore;
  }
});

test("an expired session clears local state without displaying an error", async () => {
  localStorage.setItem("activeTimetableGenerationId", "old-job");
  api.defaults.adapter = async (config) => {
    throw {
      config,
      response: { status: 401, data: { message: "Session expired" } },
    };
  };
  await assert.rejects(api.get("/classes"));
  assert.equal(useAuthStore.getState().user, null);
  assert.equal(useAuthStore.getState().isAuthenticated, false);
  assert.ok(localStorage.getItem(marker));
  assert.equal(localStorage.getItem("activeTimetableGenerationId"), null);
  assert.deepEqual(navigation, ["/auth/login"]);
});

test("another tab's logout clears this tab and cancels pending requests", async () => {
  let finishRequest;
  let signal;
  localStorage.setItem("activeTimetableGenerationId", "old-job");
  api.defaults.adapter = (config) => {
    signal = config.signal;
    return new Promise((resolve) => {
      finishRequest = () => resolve(response(config));
    });
  };
  const request = api.get("/classes");
  handleLogoutStorage({ key: marker, newValue: "signed-out" });
  assert.equal(signal.aborted, true);
  assert.equal(useAuthStore.getState().user, null);
  assert.equal(localStorage.getItem("activeTimetableGenerationId"), null);
  assert.deepEqual(navigation, ["/auth/login"]);
  finishRequest();
  await assert.rejects(request);
});
