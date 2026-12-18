import { MAX_URL_LENGTH } from '../config/limits'

/**
 * Field-level sanitisers. Every value that reaches the layout state, from the
 * properties panel, an import or localStorage, goes through one of these.
 * Each returns the cleaned value, or `undefined` when the input is unusable.
 */

// Control characters (Unicode category Cc) except tab and newline, plus
// bidi override characters that can visually disguise text.
const UNSAFE_CHARS = /(?![\t\n])\p{Cc}|[\u202A-\u202E\u2066-\u2069]/gu

export function sanitizeText(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined
  return value.replace(UNSAFE_CHARS, '').slice(0, maxLength)
}

const SAFE_PROTOCOLS = new Set(['http:', 'https:'])

/**
 * Accepts only absolute http(s) URLs. Rejects `javascript:`, `data:`,
 * `vbscript:`, protocol-relative and relative URLs, and anything containing
 * whitespace or control characters (which browsers strip, and attackers use to
 * smuggle schemes past naive checks). Returns the normalised href.
 */
export function sanitizeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (trimmed === '' || trimmed.length > MAX_URL_LENGTH) return undefined
  if (/[\s\p{Cc}]/u.test(trimmed)) return undefined
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return undefined
  }
  if (!SAFE_PROTOCOLS.has(url.protocol)) return undefined
  if (url.username || url.password) return undefined
  return url.href
}

/** Like sanitizeUrl, but an empty string means "not set" and is allowed. */
export function sanitizeOptionalUrl(value: unknown): string | undefined {
  if (value === '') return ''
  return sanitizeUrl(value)
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/**
 * Colours are restricted to `#rrggbb` or `transparent`, so a style value can
 * never carry `url(...)`, `expression(...)` or extra declarations.
 */
export function sanitizeColor(value: unknown, allowTransparent = false): string | undefined {
  if (typeof value !== 'string') return undefined
  if (allowTransparent && value === 'transparent') return value
  return HEX_COLOR.test(value) ? value.toLowerCase() : undefined
}

export function sanitizeInt(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function sanitizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T | undefined {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined
}
