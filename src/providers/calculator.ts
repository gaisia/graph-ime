import type { TextCandidate, TextProvider } from "../domain/types.js";

export function evaluateMath(raw: string): string | null {
  if (!/^[\d+\-*/().]+$/.test(raw) || !/[+\-*/]/.test(raw)) return null;
  let index = 0;

  const parseFactor = (): number | null => {
    let sign = 1;
    if (raw[index] === "-") {
      sign = -1;
      index += 1;
    }
    if (raw[index] === "(") {
      index += 1;
      const inner = parseAdd();
      if (inner === null || raw[index] !== ")") return null;
      index += 1;
      return sign * inner;
    }
    const start = index;
    while (index < raw.length && /[\d.]/.test(raw[index] ?? "")) index += 1;
    if (start === index) return null;
    const value = Number(raw.slice(start, index));
    if (!Number.isFinite(value)) return null;
    return sign * value;
  };

  const parseTerm = (): number | null => {
    let value = parseFactor();
    if (value === null) return null;
    while (raw[index] === "*" || raw[index] === "/") {
      const operator = raw[index];
      index += 1;
      const right = parseFactor();
      if (right === null || (operator === "/" && right === 0)) return null;
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  };

  const parseAdd = (): number | null => {
    let value = parseTerm();
    if (value === null) return null;
    while (raw[index] === "+" || raw[index] === "-") {
      const operator = raw[index];
      index += 1;
      const right = parseTerm();
      if (right === null) return null;
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  };

  const value = parseAdd();
  if (value === null || index !== raw.length || !Number.isFinite(value)) return null;
  if (Number.isInteger(value)) return String(value);
  return String(Math.round(value * 1_000_000) / 1_000_000);
}

export function withCalculator(inner: TextProvider, enabled: boolean): TextProvider {
  return {
    suggest(raw: string): TextCandidate[] {
      const text = inner.suggest(raw);
      if (!enabled) return text;
      const math = evaluateMath(raw);
      if (!math) return text;
      return [{ text: math, reading: raw, score: 2_000_000 }, ...text];
    },
  };
}
