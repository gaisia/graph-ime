import path from "node:path";
import type { GenerateGifResult } from "../../core/types/contracts.js";

export type InsertTargetType = "rich_text" | "plain_text";

export interface InsertPayload {
  type: "gif" | "text";
  content: string;
}

export interface InsertPipelineOptions {
  plainTextFallbackBaseUrl?: string;
}

export class InsertPipeline {
  constructor(private readonly options: InsertPipelineOptions = {}) {}

  buildPayload(result: GenerateGifResult, target: InsertTargetType): InsertPayload {
    if (target === "rich_text" && result.gifPath) {
      return {
        type: "gif",
        content: result.gifPath,
      };
    }

    const fallback = this.buildPlainTextFallback(result);
    return {
      type: "text",
      content: fallback,
    };
  }

  private buildPlainTextFallback(result: GenerateGifResult): string {
    if (this.options.plainTextFallbackBaseUrl && result.gifPath) {
      const fileName = path.basename(result.gifPath);
      return `${this.options.plainTextFallbackBaseUrl.replace(/\/$/, "")}/${fileName}`;
    }
    return `[GIF:${result.normalizedPrompt}]`;
  }
}
