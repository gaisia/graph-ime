import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { GifCacheStore, type CachedGifEntry } from "../cache/GifCacheStore.js";
import { UsageTracker } from "../metrics/UsageTracker.js";
import { PromptParser } from "../prompt/PromptParser.js";
import type {
  FrameComposerLike,
  GenerateGifRequest,
  GenerateGifResult,
  GifEncoderLike,
  OpenAiImageClientLike,
  ParsedSlashPrompt,
} from "../types/contracts.js";

export interface GenerationGatewayOptions {
  minFrames?: number;
  minPromptLength: number;
  maxFrames: number;
  semanticThreshold: number;
  providerName?: "openai" | "pollinations";
}

export class GenerationGateway {
  constructor(
    private readonly parser: PromptParser,
    private readonly cacheStore: GifCacheStore,
    private readonly openAiClient: OpenAiImageClientLike,
    private readonly frameComposer: FrameComposerLike,
    private readonly gifEncoder: GifEncoderLike,
    private readonly usageTracker: UsageTracker,
    private readonly options: GenerationGatewayOptions,
  ) {}

  async init(): Promise<void> {
    await this.cacheStore.init();
  }

  async generateFromComposition(
    composition: string,
    forceRegenerate = false,
  ): Promise<GenerateGifResult | null> {
    const parsed = this.parser.parseSlashInput(composition);
    if (!parsed) {
      return null;
    }
    return this.generateFromParsed(parsed, forceRegenerate);
  }

  async generateFromParsed(
    parsed: ParsedSlashPrompt,
    forceRegenerate = false,
  ): Promise<GenerateGifResult> {
    this.usageTracker.recordRequest();
    const req = toRequest(parsed, forceRegenerate);
    const providerName = this.options.providerName ?? "openai";
    if (req.prompt.trim().length < this.options.minPromptLength) {
      this.usageTracker.recordFailedRequest();
      return {
        jobId: randomUUID(),
        previewImagePath: "",
        status: "failed",
        source: providerName,
        normalizedPrompt: parsed.normalizedPrompt,
        failureReason: `Prompt must be at least ${this.options.minPromptLength} characters.`,
      };
    }

    if (!forceRegenerate) {
      const exact = this.cacheStore.getExact(req);
      if (exact) {
        this.usageTracker.recordCacheExactHit();
        return this.buildCachedResult(exact, "cache_exact");
      }

      const semantic = this.cacheStore.findSemantic(req, this.options.semanticThreshold);
      if (semantic) {
        this.usageTracker.recordCacheSemanticHit();
        return this.buildCachedResult(semantic, "cache_semantic");
      }
    }

    this.usageTracker.recordCloudCall();
    try {
      const frameCount = computeFrameCount(req.durationMs, req.fps, this.options.maxFrames);
      const minFrames = this.options.minFrames ?? 2;
      const framePrompts = this.frameComposer.buildFramePrompts(
        buildPromptWithStyle(req.prompt, req.style),
        Math.max(minFrames, frameCount),
      );
      const jobId = randomUUID();
      const preview = await this.openAiClient.generateImage(framePrompts[0], req.width, req.height);
      const previewPath = this.cacheStore.getAssetPath(`${jobId}-preview`, "png");
      await ensureParentDir(previewPath);
      await writeFile(previewPath, preview.pngBuffer);

      const pngFrames: Buffer[] = [preview.pngBuffer];
      for (const framePrompt of framePrompts.slice(1)) {
        const frame = await this.openAiClient.generateImage(framePrompt, req.width, req.height);
        pngFrames.push(frame.pngBuffer);
      }

      const gifBuffer = this.gifEncoder.encodePngFrames(pngFrames, req.fps);
      const gifPath = this.cacheStore.getAssetPath(jobId, "gif");
      await ensureParentDir(gifPath);
      await writeFile(gifPath, gifBuffer);

      const entry: CachedGifEntry = {
        key: this.cacheStore.buildCacheKey(req),
        prompt: req.prompt,
        normalizedPrompt: parsed.normalizedPrompt,
        style: req.style?.toLowerCase(),
        width: req.width,
        height: req.height,
        fps: req.fps,
        durationMs: req.durationMs,
        previewImagePath: previewPath,
        gifPath,
        createdAt: new Date().toISOString(),
        lastUsedAt: new Date().toISOString(),
      };
      await this.cacheStore.upsert(entry);

      return {
        jobId,
        previewImagePath: previewPath,
        gifPath,
        status: "ready",
        source: providerName,
        normalizedPrompt: parsed.normalizedPrompt,
      };
    } catch (error) {
      this.usageTracker.recordFailedRequest();
      return {
        jobId: randomUUID(),
        previewImagePath: "",
        status: "failed",
        source: providerName,
        normalizedPrompt: parsed.normalizedPrompt,
        failureReason: error instanceof Error ? error.message : "Unknown generation error",
      };
    }
  }

  getUsageStats() {
    return this.usageTracker.getStats();
  }

  private buildCachedResult(entry: CachedGifEntry, source: "cache_exact" | "cache_semantic"): GenerateGifResult {
    return {
      jobId: randomUUID(),
      previewImagePath: entry.previewImagePath,
      gifPath: entry.gifPath,
      status: "ready",
      source,
      normalizedPrompt: entry.normalizedPrompt,
    };
  }
}

function toRequest(parsed: ParsedSlashPrompt, forceRegenerate: boolean): GenerateGifRequest {
  return {
    prompt: parsed.prompt,
    style: parsed.style,
    width: parsed.width,
    height: parsed.height,
    fps: parsed.fps,
    durationMs: parsed.durationMs,
    forceRegenerate,
  };
}

function computeFrameCount(durationMs: number, fps: number, maxFrames: number): number {
  const rawFrames = Math.max(1, Math.round((durationMs / 1000) * fps));
  return Math.max(1, Math.min(maxFrames, rawFrames));
}

function buildPromptWithStyle(prompt: string, style?: string): string {
  return style ? `${prompt}, style: ${style}` : prompt;
}

async function ensureParentDir(filePath: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
}
