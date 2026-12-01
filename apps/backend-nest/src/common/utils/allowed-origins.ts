const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173', 'https://localhost'];

function normalizeOrigin(value: string): string | undefined {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    return parsed.origin;
  } catch {
    return undefined;
  }
}

export function getAllowedOrigins(): string[] {
  const configured =
    process.env.ALLOWED_ORIGINS ??
    process.env.VITE_FRONTEND_URL ??
    process.env.FRONTEND_URL ??
    DEFAULT_ALLOWED_ORIGINS.join(',');

  return configured
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin));
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  return Boolean(origin && getAllowedOrigins().includes(origin));
}

export function corsOriginCallback(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void,
): void {
  callback(null, isAllowedOrigin(origin));
}
