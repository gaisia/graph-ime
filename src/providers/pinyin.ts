import type { TextCandidate, TextProvider } from "../domain/types.js";
import { LEXICON, SYLLABLE_CHARS } from "./pinyinData.js";

type Piece = { reading: string; text: string; score: number };

const lexicon: Piece[] = LEXICON.map(([reading, text, score]) => ({ reading, text, score }));

const syllables = new Map<string, string[]>();
for (const item of SYLLABLE_CHARS.split(/[;\n]+/)) {
  const [reading, chars] = item.trim().split(":");
  if (!reading || !chars) continue;
  syllables.set(
    reading.trim(),
    chars.split(",").map((char) => char.trim()).filter((char) => char.length > 0),
  );
}

const syllableList = [...syllables.keys()].sort((a, b) => b.length - a.length);

export function normalizePinyin(raw: string): string {
  return raw.toLowerCase().replace(/'/g, "").replace(/[^a-z]/g, "");
}

export function suggestPinyin(raw: string): TextCandidate[] {
  const spelling = normalizePinyin(raw);
  if (!spelling) return [];

  const byKey = new Map<string, TextCandidate>();
  const add = (candidate: TextCandidate) => {
    const key = `${candidate.text}\0${candidate.reading}`;
    const existing = byKey.get(key);
    if (!existing || candidate.score > existing.score) byKey.set(key, candidate);
  };

  for (const entry of lexicon) {
    if (!spelling.startsWith(entry.reading)) continue;
    add({
      text: entry.text,
      reading: entry.reading,
      score: rankScore(entry.reading, spelling, entry.score),
    });
  }

  const sentence = bestSentence(spelling);
  if (sentence) {
    add({
      text: sentence.text,
      reading: spelling,
      score: rankScore(spelling, spelling, sentence.score),
    });
  }

  const syllable = syllableList.find((item) => spelling.startsWith(item));
  const chars = syllable ? syllables.get(syllable) : undefined;
  if (syllable && chars) {
    chars.slice(0, 3).forEach((text, index) => {
      add({
        text,
        reading: syllable,
        score: rankScore(syllable, spelling, [24, 16, 10][index] ?? 8),
      });
    });
  }

  return [...byKey.values()]
    .sort((a, b) => b.score - a.score || a.text.localeCompare(b.text, "zh-CN") || a.reading.localeCompare(b.reading))
    .slice(0, 20);
}

export function createPinyinProvider(): TextProvider {
  return { suggest: suggestPinyin };
}

function rankScore(reading: string, spelling: string, linguistic: number): number {
  const exact = reading.length === spelling.length ? 10_000 : 0;
  return exact + reading.length * 10 + linguistic;
}

function bestSentence(spelling: string): { text: string; score: number } | null {
  const limit = spelling.length;
  const paths: Array<{ pieces: number; score: number; text: string } | null> = Array(limit + 1).fill(null);
  paths[0] = { pieces: 0, score: 0, text: "" };

  for (let index = 0; index < limit; index += 1) {
    const current = paths[index];
    if (!current) continue;
    for (const piece of piecesAt(spelling, index)) {
      const nextIndex = index + piece.reading.length;
      const next = {
        pieces: current.pieces + 1,
        score: current.score + piece.score,
        text: `${current.text}${piece.text}`,
      };
      const existing = paths[nextIndex];
      const fewerPieces = !existing || next.pieces < existing.pieces;
      const samePiecesHigherScore = existing !== null && existing !== undefined && next.pieces === existing.pieces && next.score > existing.score;
      if (fewerPieces || samePiecesHigherScore) paths[nextIndex] = next;
    }
  }

  const winner = paths[limit];
  if (!winner || winner.text.length === 0) return null;
  return { text: winner.text, score: winner.score };
}

function piecesAt(spelling: string, index: number): Piece[] {
  const pieces: Piece[] = [];
  for (const entry of lexicon) {
    if (spelling.startsWith(entry.reading, index)) pieces.push(entry);
  }
  for (const reading of syllableList) {
    if (!spelling.startsWith(reading, index)) continue;
    const chars = syllables.get(reading) ?? [];
    const text = chars[0];
    if (!text) continue;
    pieces.push({ reading, text, score: 24 });
  }
  pieces.sort((a, b) => b.reading.length - a.reading.length || b.score - a.score);
  return pieces;
}
