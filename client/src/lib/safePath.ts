// Only allows paths on this site, so a crafted link can't send someone to another site after sign-in
export function safePath(
  path: string | null | undefined,
  origin: string,
): string {
  if (!path || !path.startsWith("/")) return "/";

  try {
    const url = new URL(path, origin);
    if (url.origin !== origin) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
