/**
 * Parse ISO / Postgres timestamps safely as UTC when no timezone suffix is present,
 * then format in IST (Asia/Kolkata) with 12-hour AM/PM time.
 */
export function parseOrderTimestamp(iso?: string | null): Date | null {
  if (!iso) return null;
  const trimmed = String(iso).trim();
  if (!trimmed) return null;

  const normalized = trimmed.replace(" ", "T");
  const hasTimezone = /(Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const date = new Date(hasTimezone ? normalized : `${normalized}Z`);
  return isNaN(date.getTime()) ? null : date;
}

export function formatOrderDateTime(
  iso?: string | null,
  options?: { includeYear?: boolean }
): string {
  const date = parseOrderTimestamp(iso);
  if (!date) return "";

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    ...(options?.includeYear !== false ? { year: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
