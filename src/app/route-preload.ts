/**
 * Route preloading utilities.
 *
 * Previously contained retryable preloader for lazy routes.
 * Routes are now eagerly loaded to avoid chunk/MIME issues on mobile.
 */

import { AboutPage } from "./pages/about";

export function createRetryablePreloader<T>(loader: () => Promise<T>): () => Promise<T> {
  let promise: Promise<T> | null = null;
  return () => {
    if (!promise) {
      promise = loader().catch((error) => {
        // Allow retry after transient chunk/network failures.
        promise = null;
        throw error;
      });
    }
    return promise;
  };
}

/** @deprecated Routes are now eagerly loaded. Returns the eager module directly. */
export function preloadAboutRoute(): Promise<{ AboutPage: typeof AboutPage }> {
  return Promise.resolve({ AboutPage });
}
