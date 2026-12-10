import { CHUNK_RELOAD_KEY, reloadOnChunkError } from "../LazyUtilities";

describe("reloadOnChunkError", () => {
  const reload = jest.fn();
  const originalLocation = window.location;

  beforeEach(() => {
    sessionStorage.clear();
    reload.mockReset();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload }
    });
  });

  afterAll(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation
    });
  });

  it("returns the module and clears the reload flag when the import succeeds", async () => {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, "true");
    const loaded = { default: () => null };

    await expect(
      reloadOnChunkError(() => Promise.resolve(loaded))
    ).resolves.toBe(loaded);
    expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads the page once when the import first fails", async () => {
    const result = reloadOnChunkError(() =>
      Promise.reject(new Error("ChunkLoadError"))
    );
    let settled = false;
    result.then(
      () => (settled = true),
      () => (settled = true)
    );
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(CHUNK_RELOAD_KEY)).toBe("true");
    expect(settled).toBe(false);
  });

  it("rethrows instead of reloading again when the import fails after a reload", async () => {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, "true");
    const error = new Error("ChunkLoadError");

    await expect(reloadOnChunkError(() => Promise.reject(error))).rejects.toBe(
      error
    );
    expect(reload).not.toHaveBeenCalled();
  });
});
