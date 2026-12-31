/* Resolves a public file. The single-file export embeds files in window.__ASSETS. */
const embedded = (globalThis as { __ASSETS?: Record<string, string> }).__ASSETS;
export const asset = (path: string) => embedded?.[path] ?? `${import.meta.env.BASE_URL}${path}`;
