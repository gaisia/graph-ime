import { getRuntimeConfig } from "./core/config/RuntimeConfig.js";
import { GifCacheStore } from "./core/cache/GifCacheStore.js";
import { FrameComposer } from "./core/gif/FrameComposer.js";
import { GifEncoder } from "./core/gif/GifEncoder.js";
import { GenerationGateway } from "./core/generation/GenerationGateway.js";
import { OpenAiImageClient } from "./core/generation/OpenAiImageClient.js";
import { UsageTracker } from "./core/metrics/UsageTracker.js";
import { PromptParser } from "./core/prompt/PromptParser.js";
import { CandidateWindowModel } from "./windows-ime/CandidateWindow/CandidateWindowModel.js";
import { InsertPipeline } from "./windows-ime/InsertPipeline/InsertPipeline.js";
import { WindowsImeCore } from "./windows-ime/WindowsImeCore/WindowsImeCore.js";

async function main(): Promise<void> {
  const config = getRuntimeConfig();
  if (!config.openAiApiKey) {
    console.error("Missing OPENAI_API_KEY. Please copy .env.example to .env and fill your key.");
    process.exit(1);
  }

  const parser = new PromptParser({
    width: config.defaultWidth,
    height: config.defaultHeight,
    fps: config.defaultFps,
    durationMs: config.defaultDurationMs,
  });
  const cache = new GifCacheStore(config.cacheDir);
  const client = new OpenAiImageClient({
    apiKey: config.openAiApiKey,
    model: config.openAiModel,
    maxAttempts: config.retryMaxAttempts,
    baseDelayMs: config.retryBaseDelayMs,
  });
  const gateway = new GenerationGateway(
    parser,
    cache,
    client,
    new FrameComposer(),
    new GifEncoder(),
    new UsageTracker(),
    {
      minPromptLength: config.minPromptLengthForGeneration,
      maxFrames: 6,
      semanticThreshold: 0.72,
    },
  );
  await gateway.init();

  const ime = new WindowsImeCore(
    gateway,
    new CandidateWindowModel(),
    new InsertPipeline({
      plainTextFallbackBaseUrl: config.plainTextFallbackBaseUrl,
    }),
    config.debounceMs,
  );

  ime.onCompositionUpdate("/猫咪跳舞 #anime 512x512 2s 6fps", "rich_text");
  await wait(config.debounceMs + 50);
  await ime.onCtrlEnter();
  const payload = ime.onEnter();
  console.log("Candidate:", ime.getCandidateSnapshot());
  console.log("Insert payload:", payload);
  console.log("Usage stats:", gateway.getUsageStats());
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

void main();
