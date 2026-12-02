import sharp from "sharp";
import type { ImageGenerationClientLike, ImageGenerationOutput } from "../types/contracts.js";

export interface PollinationsImageClientOptions {
  baseUrl: string;
  model: string;
  timeoutMs?: number;
  maxAttempts?: number;
  baseDelayMs?: number;
}

export class PollinationsImageClient implements ImageGenerationClientLike {
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;

  constructor(private readonly options: PollinationsImageClientOptions) {
    this.timeoutMs = options.timeoutMs ?? 45_000;
    this.maxAttempts = options.maxAttempts ?? 3;
    this.baseDelayMs = options.baseDelayMs ?? 300;
  }

  async generateImage(prompt: string, width: number, height: number): Promise<ImageGenerationOutput> {
    return this.withRetry(async () => {
      const url = this.buildUrl(prompt, width, height);
      const response = await fetch(url, {
        signal: AbortSignal.timeout(this.timeoutMs),
        headers: {
          Accept: "image/*",
        },
      });

      if (!response.ok) {
        const retryAfterHeader = response.headers.get("retry-after");
        if (response.status === 402 || response.status === 429) {
          throw new PollinationsRetryableError(
            `Pollinations request failed: ${response.status} ${response.statusText}`,
            parseRetryAfterMs(retryAfterHeader),
          );
        }
        throw new Error(`Pollinations request failed: ${response.status} ${response.statusText}`);
      }

      const rawBytes = Buffer.from(await response.arrayBuffer());
      const pngBuffer = await sharp(rawBytes).png().toBuffer();
      return {
        pngBuffer,
        revisedPrompt: prompt,
      };
    });
  }

  private buildUrl(prompt: string, width: number, height: number): string {
    const normalizedBase = this.options.baseUrl.replace(/\/$/, "");
    const encodedPrompt = encodeURIComponent(prompt);
    const seed = Math.floor(Math.random() * 1_000_000_000);
    const query = new URLSearchParams({
      width: String(width),
      height: String(height),
      model: this.options.model,
      nologo: "true",
      private: "true",
      safe: "true",
      seed: String(seed),
    });
    return `${normalizedBase}/prompt/${encodedPrompt}?${query.toString()}`;
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let attempt = 0;
    let lastError: unknown;
    while (attempt < this.maxAttempts) {
      attempt += 1;
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        if (attempt >= this.maxAttempts) {
          break;
        }
        const retryAfterMs = getRetryAfterMs(error);
        const delayMs =
          retryAfterMs !== undefined
            ? Math.max(retryAfterMs, this.baseDelayMs)
            : this.baseDelayMs * (2 ** (attempt - 1));
        await sleep(delayMs);
      }
    }
    throw lastError;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(raw: string | null): number | undefined {
  if (!raw) {
    return undefined;
  }
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.ceil(seconds * 1000);
  }
  return undefined;
}

function getRetryAfterMs(error: unknown): number | undefined {
  if (error instanceof PollinationsRetryableError) {
    return error.retryAfterMs;
  }
  return undefined;
}

class PollinationsRetryableError extends Error {
  constructor(message: string, public readonly retryAfterMs?: number) {
    super(message);
  }
}
