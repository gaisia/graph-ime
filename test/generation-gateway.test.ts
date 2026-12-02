import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { GifCacheStore } from "../src/core/cache/GifCacheStore.js";
import { GenerationGateway } from "../src/core/generation/GenerationGateway.js";
import { FrameComposer } from "../src/core/gif/FrameComposer.js";
import { GifEncoder } from "../src/core/gif/GifEncoder.js";
import { UsageTracker } from "../src/core/metrics/UsageTracker.js";
import { PromptParser } from "../src/core/prompt/PromptParser.js";
import type { ImageGenerationOutput, OpenAiImageClientLike } from "../src/core/types/contracts.js";

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0, tempDirs.length)) {
    await rm(dir, { recursive: true, force: true });
  }
});

describe("GenerationGateway", () => {
  it("reuses exact cache to avoid extra cloud calls", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "gif-gateway-"));
    tempDirs.push(dir);
    const parser = new PromptParser({
      width: 32,
      height: 32,
      fps: 4,
      durationMs: 1000,
    });
    const store = new GifCacheStore(dir);
    const client = new FakeOpenAiClient();
    const usage = new UsageTracker();
    const gateway = new GenerationGateway(
      parser,
      store,
      client,
      new FrameComposer(),
      new GifEncoder(),
      usage,
      {
        minPromptLength: 2,
        maxFrames: 3,
        semanticThreshold: 0.72,
      },
    );
    await gateway.init();

    const first = await gateway.generateFromComposition("/cat dancing");
    expect(first?.status).toBe("ready");
    expect(first?.source).toBe("openai");
    expect(client.callCount).toBe(3);

    const second = await gateway.generateFromComposition("/cat dancing");
    expect(second?.status).toBe("ready");
    expect(second?.source).toBe("cache_exact");
    expect(client.callCount).toBe(3);
    expect(gateway.getUsageStats().estimatedSavedTokens).toBeGreaterThan(0);
  });

  it("rejects too short prompt without calling cloud", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "gif-gateway-short-"));
    tempDirs.push(dir);
    const parser = new PromptParser({
      width: 32,
      height: 32,
      fps: 4,
      durationMs: 1000,
    });
    const store = new GifCacheStore(dir);
    const client = new FakeOpenAiClient();
    const gateway = new GenerationGateway(
      parser,
      store,
      client,
      new FrameComposer(),
      new GifEncoder(),
      new UsageTracker(),
      {
        minPromptLength: 2,
        maxFrames: 3,
        semanticThreshold: 0.72,
      },
    );
    await gateway.init();
    const result = await gateway.generateFromComposition("/a");
    expect(result?.status).toBe("failed");
    expect(result?.failureReason).toContain("at least");
    expect(client.callCount).toBe(0);
  });
});

class FakeOpenAiClient implements OpenAiImageClientLike {
  callCount = 0;

  async generateImage(prompt: string): Promise<ImageGenerationOutput> {
    this.callCount += 1;
    return {
      pngBuffer: createSolidPng(32, 32, colorFromPrompt(prompt)),
    };
  }
}

function createSolidPng(
  width: number,
  height: number,
  rgba: [number, number, number, number],
): Buffer {
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    png.data[idx] = rgba[0];
    png.data[idx + 1] = rgba[1];
    png.data[idx + 2] = rgba[2];
    png.data[idx + 3] = rgba[3];
  }
  return PNG.sync.write(png);
}

function colorFromPrompt(prompt: string): [number, number, number, number] {
  const checksum = [...prompt].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return [checksum % 255, (checksum * 3) % 255, (checksum * 7) % 255, 255];
}
