import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";
import { GifCacheStore } from "../core/cache/GifCacheStore.js";
import { GenerationGateway } from "../core/generation/GenerationGateway.js";
import { FrameComposer } from "../core/gif/FrameComposer.js";
import { GifEncoder } from "../core/gif/GifEncoder.js";
import { UsageTracker } from "../core/metrics/UsageTracker.js";
import { PromptParser } from "../core/prompt/PromptParser.js";
import type {
  GenerateGifResult,
  ImageGenerationOutput,
  OpenAiImageClientLike,
} from "../core/types/contracts.js";
import { CandidateWindowModel } from "../windows-ime/CandidateWindow/CandidateWindowModel.js";
import { InsertPipeline } from "../windows-ime/InsertPipeline/InsertPipeline.js";
import { WindowsImeCore } from "../windows-ime/WindowsImeCore/WindowsImeCore.js";

const artifactDir = "/opt/cursor/artifacts/mock-ime-demo";
const cacheDir = path.join(artifactDir, "cache");

async function main(): Promise<void> {
  await rm(artifactDir, { recursive: true, force: true });
  await mkdir(artifactDir, { recursive: true });
  await mkdir(cacheDir, { recursive: true });

  const parser = new PromptParser({
    width: 128,
    height: 128,
    fps: 5,
    durationMs: 1200,
  });
  const gateway = new GenerationGateway(
    parser,
    new GifCacheStore(cacheDir),
    new FakeRealtimeImageClient(220),
    new FrameComposer(),
    new GifEncoder(),
    new UsageTracker(),
    {
      minPromptLength: 2,
      maxFrames: 4,
      semanticThreshold: 0.66,
    },
  );
  await gateway.init();

  const ime = new WindowsImeCore(
    gateway,
    new CandidateWindowModel(),
    new InsertPipeline({
      plainTextFallbackBaseUrl: "https://gif.example.com",
    }),
    120,
  );

  const traces: string[] = [];
  const createdGifs: Array<{ tag: string; path: string; source: string }> = [];

  logTrace(traces, "STEP1", "首次输入，触发云端生成（mock）");
  const first = await runComposition(ime, "/dancing cat party #anime 128x128 1s 4fps", "rich_text");
  if (first?.gifPath) {
    const target = path.join(artifactDir, "step1_first_generate.gif");
    await cp(first.gifPath, target);
    createdGifs.push({ tag: "step1_first_generate", path: target, source: first.source });
  }

  logTrace(traces, "STEP2", "重复同提示词，触发精确缓存命中");
  const second = await runComposition(ime, "/dancing cat party #anime 128x128 1s 4fps", "plain_text");
  if (second?.gifPath) {
    const target = path.join(artifactDir, "step2_exact_cache_hit.gif");
    await cp(second.gifPath, target);
    createdGifs.push({ tag: "step2_exact_cache_hit", path: target, source: second.source });
  }

  logTrace(traces, "STEP3", "语序变化提示词，触发语义缓存命中");
  const third = await runComposition(ime, "/party cat dancing #anime 128x128 1s 4fps", "plain_text");
  if (third?.gifPath) {
    const target = path.join(artifactDir, "step3_semantic_cache_hit.gif");
    await cp(third.gifPath, target);
    createdGifs.push({ tag: "step3_semantic_cache_hit", path: target, source: third.source });
  }

  logTrace(traces, "STEP4", "Ctrl+Enter 强制重生，跳过缓存");
  ime.onCompositionUpdate("/dancing cat party #anime 128x128 1s 4fps", "rich_text");
  await wait(50);
  await ime.onCtrlEnter();
  const forced = await waitForResult(ime);
  if (forced?.gifPath) {
    const target = path.join(artifactDir, "step4_force_regenerate.gif");
    await cp(forced.gifPath, target);
    createdGifs.push({ tag: "step4_force_regenerate", path: target, source: forced.source });
  }

  const insertPayload = ime.onEnter();
  const usage = gateway.getUsageStats();

  traces.push("");
  traces.push("=== FINAL SNAPSHOT ===");
  traces.push(JSON.stringify(ime.getCandidateSnapshot(), null, 2));
  traces.push("=== INSERT PAYLOAD ===");
  traces.push(JSON.stringify(insertPayload, null, 2));
  traces.push("=== USAGE STATS ===");
  traces.push(JSON.stringify(usage, null, 2));
  traces.push("=== GENERATED GIFS ===");
  traces.push(JSON.stringify(createdGifs, null, 2));

  const summaryPath = path.join(artifactDir, "walkthrough_summary.json");
  await writeJson(summaryPath, {
    usage,
    generatedGifs: createdGifs,
    finalInsertPayload: insertPayload,
  });

  const logPath = path.join(artifactDir, "walkthrough.log");
  await writeFile(logPath, traces.join("\n"), "utf8");

  console.log(`Mock walkthrough finished. Log: ${logPath}`);
  console.log(`Summary: ${summaryPath}`);
  console.log(`GIF artifacts:`);
  for (const item of createdGifs) {
    console.log(`- ${item.tag}: ${item.path} (source=${item.source})`);
  }
}

async function runComposition(
  ime: WindowsImeCore,
  composition: string,
  target: "rich_text" | "plain_text",
): Promise<GenerateGifResult | undefined> {
  ime.onCompositionUpdate(composition, target);
  await wait(250);
  return waitForResult(ime);
}

async function waitForResult(ime: WindowsImeCore): Promise<GenerateGifResult | undefined> {
  const start = Date.now();
  while (Date.now() - start < 12_000) {
    const snapshot = ime.getCandidateSnapshot();
    if (snapshot.status === "ready") {
      return snapshot.latestResult;
    }
    if (snapshot.status === "failed") {
      throw new Error(`Generation failed: ${snapshot.lastError ?? "unknown error"}`);
    }
    await wait(80);
  }
  throw new Error("Timed out waiting for generation result.");
}

function logTrace(traces: string[], step: string, message: string): void {
  const now = new Date().toISOString();
  traces.push(`[${now}] ${step} ${message}`);
}

async function writeJson(filePath: string, payload: unknown): Promise<void> {
  await writeFile(filePath, JSON.stringify(payload, null, 2), "utf8");
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class FakeRealtimeImageClient implements OpenAiImageClientLike {
  private callCount = 0;

  constructor(private readonly delayMs: number) {}

  async generateImage(prompt: string, width: number, height: number): Promise<ImageGenerationOutput> {
    this.callCount += 1;
    await wait(this.delayMs);
    return {
      pngBuffer: createPatternPng(width, height, prompt, this.callCount),
      revisedPrompt: `mock:${prompt}`,
    };
  }
}

function createPatternPng(width: number, height: number, prompt: string, seed: number): Buffer {
  const png = new PNG({ width, height });
  const hash = hashText(prompt) + seed * 31;
  const baseR = hash % 255;
  const baseG = (hash * 3) % 255;
  const baseB = (hash * 7) % 255;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (width * y + x) * 4;
      const wobble = (x * 5 + y * 3 + seed * 17) % 70;
      png.data[idx] = (baseR + wobble) % 255;
      png.data[idx + 1] = (baseG + wobble * 2) % 255;
      png.data[idx + 2] = (baseB + wobble * 3) % 255;
      png.data[idx + 3] = 255;
    }
  }

  return PNG.sync.write(png);
}

function hashText(text: string): number {
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

void main();
