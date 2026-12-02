import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizePrompt } from "../prompt/PromptParser.js";
import type { GenerateGifRequest } from "../types/contracts.js";

export interface CachedGifEntry {
  key: string;
  prompt: string;
  normalizedPrompt: string;
  style?: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  previewImagePath: string;
  gifPath: string;
  createdAt: string;
  lastUsedAt: string;
}

interface CacheIndexPayload {
  entries: CachedGifEntry[];
}

export class GifCacheStore {
  private readonly memory = new Map<string, CachedGifEntry>();
  private readonly indexPath: string;

  constructor(
    private readonly baseDir: string,
    private readonly maxEntries: number = 200,
  ) {
    this.indexPath = path.join(this.baseDir, "index.json");
  }

  async init(): Promise<void> {
    await mkdir(this.baseDir, { recursive: true });
    try {
      const raw = await readFile(this.indexPath, "utf8");
      const parsed = JSON.parse(raw) as CacheIndexPayload;
      for (const entry of parsed.entries ?? []) {
        this.memory.set(entry.key, entry);
      }
    } catch {
      await this.persist();
    }
  }

  buildCacheKey(req: Pick<GenerateGifRequest, "prompt" | "style" | "width" | "height" | "fps" | "durationMs">): string {
    const normalized = normalizePrompt(req.prompt);
    const style = req.style?.toLowerCase() ?? "";
    return [
      normalized,
      style,
      req.width,
      req.height,
      req.fps,
      req.durationMs,
    ].join("|");
  }

  getExact(req: Pick<GenerateGifRequest, "prompt" | "style" | "width" | "height" | "fps" | "durationMs">): CachedGifEntry | undefined {
    const key = this.buildCacheKey(req);
    const existing = this.memory.get(key);
    if (!existing) {
      return undefined;
    }
    existing.lastUsedAt = new Date().toISOString();
    this.memory.set(existing.key, existing);
    return existing;
  }

  findSemantic(
    req: Pick<GenerateGifRequest, "prompt" | "style" | "width" | "height" | "fps" | "durationMs">,
    threshold = 0.72,
  ): CachedGifEntry | undefined {
    const normalized = normalizePrompt(req.prompt);
    const candidates = [...this.memory.values()].filter((entry) => {
      return (
        entry.style === (req.style?.toLowerCase() ?? undefined) &&
        entry.width === req.width &&
        entry.height === req.height &&
        entry.fps === req.fps &&
        entry.durationMs === req.durationMs
      );
    });

    let best: { score: number; entry: CachedGifEntry } | undefined;
    for (const candidate of candidates) {
      const score = tokenDiceCoefficient(normalized, candidate.normalizedPrompt);
      if (!best || score > best.score) {
        best = { score, entry: candidate };
      }
    }

    if (!best || best.score < threshold) {
      return undefined;
    }

    best.entry.lastUsedAt = new Date().toISOString();
    this.memory.set(best.entry.key, best.entry);
    return best.entry;
  }

  async upsert(entry: CachedGifEntry): Promise<void> {
    this.memory.set(entry.key, entry);
    this.evictIfNeeded();
    await this.persist();
  }

  getAssetPath(jobId: string, ext: "png" | "gif"): string {
    return path.join(this.baseDir, `${jobId}.${ext}`);
  }

  private async persist(): Promise<void> {
    await mkdir(this.baseDir, { recursive: true });
    const payload: CacheIndexPayload = {
      entries: [...this.memory.values()],
    };
    await writeFile(this.indexPath, JSON.stringify(payload, null, 2), "utf8");
  }

  private evictIfNeeded(): void {
    if (this.memory.size <= this.maxEntries) {
      return;
    }
    const entriesByLastUsed = [...this.memory.values()].sort((a, b) =>
      a.lastUsedAt.localeCompare(b.lastUsedAt),
    );
    const toRemove = this.memory.size - this.maxEntries;
    for (let i = 0; i < toRemove; i += 1) {
      this.memory.delete(entriesByLastUsed[i].key);
    }
  }
}

function tokenDiceCoefficient(a: string, b: string): number {
  const tokenizedA = tokenize(a);
  const tokenizedB = tokenize(b);
  if (tokenizedA.size === 0 || tokenizedB.size === 0) {
    return 0;
  }
  let intersection = 0;
  for (const token of tokenizedA) {
    if (tokenizedB.has(token)) {
      intersection += 1;
    }
  }
  return (2 * intersection) / (tokenizedA.size + tokenizedB.size);
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean),
  );
}
