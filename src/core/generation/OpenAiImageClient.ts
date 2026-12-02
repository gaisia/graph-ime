import OpenAI from "openai";
import type { ImageGenerationOutput, OpenAiImageClientLike } from "../types/contracts.js";

export interface OpenAiImageClientOptions {
  apiKey: string;
  model: string;
  maxAttempts?: number;
  baseDelayMs?: number;
}

export class OpenAiImageClient implements OpenAiImageClientLike {
  private readonly client: OpenAI;
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;

  constructor(private readonly options: OpenAiImageClientOptions) {
    this.client = new OpenAI({ apiKey: options.apiKey });
    this.maxAttempts = options.maxAttempts ?? 3;
    this.baseDelayMs = options.baseDelayMs ?? 300;
  }

  async generateImage(prompt: string, width: number, height: number): Promise<ImageGenerationOutput> {
    return this.withRetry(async () => {
      const response = await this.client.images.generate({
        model: this.options.model,
        prompt,
        size: `${width}x${height}`,
      });

      const item = response.data?.[0];
      if (!item?.b64_json) {
        throw new Error("OpenAI did not return image bytes.");
      }
      return {
        pngBuffer: Buffer.from(item.b64_json, "base64"),
        revisedPrompt: item.revised_prompt ?? undefined,
      };
    });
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
        const delay = this.baseDelayMs * (2 ** (attempt - 1));
        await sleep(delay);
      }
    }
    throw lastError;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
