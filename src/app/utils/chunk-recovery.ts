const CHUNK_RECOVERY_RELOADED_FLAG = "atlas_chunk_recovery_reloaded";

function readErrorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (
    error
    && typeof error === "object"
    && "message" in error
    && typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "";
}

export function isRecoverableChunkLoadError(error: unknown): boolean {
  const message = readErrorMessage(error).toLowerCase();
  if (!message) return false;

  return (
    message.includes("failed to fetch dynamically imported module")
    || message.includes("importing a module script failed")
    || message.includes("failed to load module script")
    || message.includes("error loading dynamically imported module")
    || message.includes("not a valid javascript mime type")
    || (message.includes("mime type") && message.includes("text/html"))
    || message.includes("cannot find module")
  );
}

function hasReloadedAlready(): boolean {
  try {
    return sessionStorage.getItem(CHUNK_RECOVERY_RELOADED_FLAG) === "1";
  } catch {
    return false;
  }
}

function markReloaded(): void {
  try {
    sessionStorage.setItem(CHUNK_RECOVERY_RELOADED_FLAG, "1");
  } catch {
    // no-op: storage may be blocked
  }
}

function reloadWithCacheBust(): void {
  const url = new URL(window.location.href);
  url.searchParams.set("_atlasChunkRetry", String(Date.now()));
  window.location.replace(url.toString());
}

function tryRecoverFromChunkError(error: unknown): void {
  if (!isRecoverableChunkLoadError(error)) return;
  if (hasReloadedAlready()) return;
  markReloaded();
  reloadWithCacheBust();
}

export function installChunkLoadRecovery(): () => void {
  if (import.meta.env.DEV) {
    return () => {};
  }

  const onError = (event: ErrorEvent) => {
    tryRecoverFromChunkError(event.error ?? event.message);
  };
  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    tryRecoverFromChunkError(event.reason);
  };

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onUnhandledRejection);

  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onUnhandledRejection);
  };
}
