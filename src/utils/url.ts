/**
 * Normalized base path without a trailing slash.
 * With base `/marlobbz-blog-site` this is `/marlobbz-blog-site`.
 * With the default root base `/` this is `''`.
 */
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Matches external URLs (`https:`, `mailto:`, etc.), protocol-relative URLs, and pure hash anchors. */
const PASSTHROUGH_RE = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i;

/**
 * Prefix a root-relative site path with the configured Astro base path.
 *
 * - External links, `mailto:`/`tel:` links, protocol-relative URLs, and `#hash` anchors are returned unchanged.
 * - Idempotent: paths that already start with the current base are not prefixed again.
 * - Query strings and hashes are preserved.
 * - The trailing slash of the input path is preserved; `/` becomes `<base>/`.
 */
export function withBase(path: string): string {
  if (!path) return `${BASE_PATH}/`;
  if (PASSTHROUGH_RE.test(path)) return path;

  const suffixIndex = path.search(/[?#]/);
  const pathname = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? '' : path.slice(suffixIndex);
  if (!pathname) return path;

  const normalized = ('/' + pathname.replace(/^\/+/, '')).replace(/\/{2,}/g, '/');

  if (BASE_PATH && (normalized === BASE_PATH || normalized.startsWith(`${BASE_PATH}/`))) {
    return normalized + suffix;
  }
  if (normalized === '/') return `${BASE_PATH}/${suffix}`;

  return `${BASE_PATH}${normalized}${suffix}`;
}
