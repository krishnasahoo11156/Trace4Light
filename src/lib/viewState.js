/**
 * Preview loading/empty/error states via `?state=` only in development.
 */
export function resolveDevPreviewState(searchParams) {
  if (process.env.NODE_ENV !== "development") {
    return "ready";
  }

  const raw = searchParams?.get("state");
  if (raw === "loading" || raw === "empty" || raw === "error") {
    return raw;
  }

  return "ready";
}
