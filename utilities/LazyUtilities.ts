import { ComponentType, lazy } from "react";

export const CHUNK_RELOAD_KEY = "chunkReloadAttempted";

type LazyModule<T> = { default: T };

export const reloadOnChunkError = <T>(
  load: () => Promise<LazyModule<T>>
): Promise<LazyModule<T>> =>
  load().then(
    module => {
      sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      return module;
    },
    error => {
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY)) throw error;
      sessionStorage.setItem(CHUNK_RELOAD_KEY, "true");
      window.location.reload();
      return new Promise<never>(() => {});
    }
  );

export const lazyWithReload = <T extends ComponentType<any>>(
  load: () => Promise<LazyModule<T>>
) => lazy(() => reloadOnChunkError(load));
