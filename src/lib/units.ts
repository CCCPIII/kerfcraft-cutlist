export type UnitSystem = 'in' | 'mm';

const MM_PER_INCH = 25.4;

/**
 * Parses decimal numbers, pure fractions ("1/8"), or mixed fractions ("24 3/4", "18-1/2")
 * and returns the numeric value in the active unit (inches or mm).
 */
export function parseDimensionInput(raw: string | number): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  const cleaned = raw.trim().replace(/["″]/g, '').replace(/mm$/i, '').trim();
  if (!cleaned) return null;

  // Mixed fraction: "24 3/4" or "24-3/4"
  const mixed = cleaned.match(/^(\d+(?:\.\d+)?)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den <= 0 || !Number.isFinite(whole) || !Number.isFinite(num)) return null;
    return whole + num / den;
  }

  // Simple fraction: "1/8" or "3/16"
  const frac = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den <= 0 || !Number.isFinite(num)) return null;
    return num / den;
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function toMm(value: number, unit: UnitSystem): number {
  return unit === 'in' ? value * MM_PER_INCH : value;
}

export function fromMm(mm: number, unit: UnitSystem): number {
  return unit === 'in' ? mm / MM_PER_INCH : mm;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Formats an inch measurement cleanly to the nearest 1/32" mixed fraction when exact,
 * or 2-decimal fallback.
 */
export function formatInches(inches: number): string {
  const rounded32 = Math.round(inches * 32);
  if (Math.abs(inches - rounded32 / 32) < 0.002) {
    const whole = Math.floor(rounded32 / 32);
    const rem = rounded32 % 32;
    if (rem === 0) return `${whole}"`;
    const div = gcd(rem, 32);
    const num = rem / div;
    const den = 32 / div;
    return whole > 0 ? `${whole} ${num}/${den}"` : `${num}/${den}"`;
  }
  return `${Number(inches.toFixed(2))}"`;
}

export function formatMm(mm: number): string {
  const rounded = Math.round(mm * 10) / 10;
  return `${rounded} mm`;
}

export function formatFromMm(mm: number, unit: UnitSystem): string {
  return unit === 'in' ? formatInches(fromMm(mm, 'in')) : formatMm(mm);
}

export function formatInputFromMm(mm: number, unit: UnitSystem): string {
  if (unit === 'mm') return String(Math.round(mm * 100) / 100);
  const inches = fromMm(mm, 'in');
  const rounded32 = Math.round(inches * 32);
  if (Math.abs(inches - rounded32 / 32) < 0.002) {
    const whole = Math.floor(rounded32 / 32);
    const rem = rounded32 % 32;
    if (rem === 0) return String(whole);
    const div = gcd(rem, 32);
    const num = rem / div;
    const den = 32 / div;
    return whole > 0 ? `${whole} ${num}/${den}` : `${num}/${den}`;
  }
  return String(Number(inches.toFixed(3)));
}

export function formatAreaFromMm2(areaMm2: number, unit: UnitSystem): string {
  if (unit === 'mm') {
    const m2 = areaMm2 / 1_000_000;
    return `${m2.toFixed(2)} m²`;
  }
  const sqFt = areaMm2 / (304.8 * 304.8);
  return `${sqFt.toFixed(2)} sq ft`;
}
