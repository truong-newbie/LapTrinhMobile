export function generateId(): string {
  const hex = '0123456789abcdef';
  const segments = [8, 4, 4, 4, 12];
  let out = '';
  for (let s = 0; s < segments.length; s++) {
    if (s > 0) {
      out += '-';
    }
    const len = segments[s];
    for (let i = 0; i < len; i++) {
      let r = Math.floor(Math.random() * 16);
      if (s === 2 && i === 0) {
        r = 4;
      } else if (s === 3 && i === 0) {
        r = (r & 0x3) | 0x8;
      }
      out += hex[r];
    }
  }
  return out;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashPassword(password: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const salted = `vv_salt_v1:${password}`;
  for (let i = 0; i < salted.length; i++) {
    const code = salted.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + (i << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `h1:${(h1 >>> 0).toString(16)}:${(h2 >>> 0).toString(16)}`;
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

export function levenshteinDistance(left: string, right: string): number {
  const a = normalizeText(left);
  const b = normalizeText(right);
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

export function levenshteinSimilarity(answer: string, expected: string): number {
  const a = normalizeText(answer);
  const b = normalizeText(expected);
  if (!b) {
    return 0;
  }
  const distance = levenshteinDistance(a, b);
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) {
    return 1;
  }
  return Math.max(0, 1 - distance / maxLen);
}
