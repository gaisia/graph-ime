import type { ParsedSlashPrompt } from "../types/contracts.js";

export interface PromptParserDefaults {
  width: number;
  height: number;
  fps: number;
  durationMs: number;
}

const FULL_WIDTH_SEPARATORS = /[，。！？；：、]/g;

export class PromptParser {
  constructor(private readonly defaults: PromptParserDefaults) {}

  parseSlashInput(composition: string): ParsedSlashPrompt | null {
    if (!composition.startsWith("/")) {
      return null;
    }

    const raw = composition.slice(1).trim();
    if (!raw) {
      return null;
    }

    const tokens = raw.split(/\s+/);
    let width = this.defaults.width;
    let height = this.defaults.height;
    let fps = this.defaults.fps;
    let durationMs = this.defaults.durationMs;
    let style: string | undefined;
    const promptTokens: string[] = [];

    for (const token of tokens) {
      if (token.startsWith("#") && token.length > 1) {
        style = token.slice(1).toLowerCase();
        continue;
      }

      const sizeMatch = token.match(/^(\d{2,4})x(\d{2,4})$/i);
      if (sizeMatch) {
        width = Number(sizeMatch[1]);
        height = Number(sizeMatch[2]);
        continue;
      }

      const fpsMatch = token.match(/^(\d{1,2})fps$/i);
      if (fpsMatch) {
        fps = Number(fpsMatch[1]);
        continue;
      }

      const secondsMatch = token.match(/^(\d{1,2})s$/i);
      if (secondsMatch) {
        durationMs = Number(secondsMatch[1]) * 1000;
        continue;
      }

      promptTokens.push(token);
    }

    const prompt = promptTokens.join(" ").trim();
    if (!prompt) {
      return null;
    }

    const normalizedPrompt = normalizePrompt(prompt);
    return {
      originalInput: composition,
      prompt,
      normalizedPrompt,
      style,
      width,
      height,
      fps,
      durationMs,
    };
  }
}

export function normalizePrompt(prompt: string): string {
  return prompt
    .trim()
    .replace(FULL_WIDTH_SEPARATORS, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();
}
