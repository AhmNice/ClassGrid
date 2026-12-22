import { lazy, type ComponentType } from "react";

export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      sessionStorage.removeItem("chunk-retry");
      return mod;
    } catch (err) {
      if (!sessionStorage.getItem("chunk-retry")) {
        sessionStorage.setItem("chunk-retry", "1");
        window.location.reload();
        return new Promise<never>(() => {}); // wait for the reload
      }
      throw err; // already retried, let ErrorElement handle it
    }
  });
}
