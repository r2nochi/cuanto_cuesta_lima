import { logger } from './logger';

/**
 * Verifica el robots.txt del host. Retorna true si scrapear está permitido
 * para nuestro User-Agent en el path indicado. Si robots.txt no se puede
 * obtener, devolvemos `false` por seguridad (mejor falso negativo que violar).
 */
export async function robotsAllows(
  baseUrl: string,
  userAgent: string,
  pathPrefix = '/',
): Promise<boolean> {
  const robotsUrl = new URL('/robots.txt', baseUrl).toString();

  try {
    const res = await fetch(robotsUrl, { headers: { 'User-Agent': userAgent } });
    if (!res.ok) {
      logger.warn({ robotsUrl, status: res.status }, 'robots.txt no accesible — abortando por seguridad');
      return false;
    }
    const body = await res.text();
    return parseAllows(body, userAgent, pathPrefix);
  } catch (err) {
    logger.warn({ err, robotsUrl }, 'No pudimos leer robots.txt — abortando por seguridad');
    return false;
  }
}

/**
 * Parser básico de robots.txt. Soporta:
 *  - User-agent: <ua> (con coincidencia case-insensitive del UA o '*')
 *  - Disallow: <path>
 *  - Allow: <path>
 *
 * Si hay una regla Disallow que matchea exactamente o como prefijo del pathPrefix,
 * y NO existe un Allow más específico, retorna false.
 */
export function parseAllows(robotsTxt: string, userAgent: string, pathPrefix: string): boolean {
  const lines = robotsTxt.split('\n').map((l) => l.trim());
  let activeUaMatches = false;
  let inAnyGroup = false;
  const disallows: string[] = [];
  const allows: string[] = [];

  const isMatchingUa = (uaLine: string): boolean => {
    if (uaLine === '*') return true;
    return userAgent.toLowerCase().includes(uaLine.toLowerCase());
  };

  for (const line of lines) {
    if (!line || line.startsWith('#')) continue;
    const [rawKey, ...rest] = line.split(':');
    if (!rawKey || rest.length === 0) continue;
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(':').split('#')[0]?.trim() ?? '';

    if (key === 'user-agent') {
      if (inAnyGroup && !activeUaMatches) {
        // Nuevo grupo, reseteamos
      }
      activeUaMatches = isMatchingUa(value);
      inAnyGroup = true;
    } else if (key === 'disallow' && activeUaMatches) {
      if (value) disallows.push(value);
    } else if (key === 'allow' && activeUaMatches) {
      if (value) allows.push(value);
    }
  }

  // Allow más específico gana
  const matchingDisallow = disallows.find((d) => pathPrefix.startsWith(d));
  const matchingAllow = allows.find((a) => pathPrefix.startsWith(a));

  if (!matchingDisallow) return true;
  if (matchingAllow && matchingAllow.length >= matchingDisallow.length) return true;
  return false;
}
