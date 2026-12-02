import { getRuntimeConfig } from "./core/config/RuntimeConfig.js";
import { GifCacheStore } from "./core/cache/GifCacheStore.js";
import { FrameComposer } from "./core/gif/FrameComposer.js";
import { GifEncoder } from "./core/gif/GifEncoder.js";
import { GenerationGateway } from "./core/generation/GenerationGateway.js";
import { createImageClient } from "./core/generation/createImageClient.js";
import { UsageTracker } from "./core/metrics/UsageTracker.js";
import { PromptParser } from "./core/prompt/PromptParser.js";
import { CandidateWindowModel } from "./windows-ime/CandidateWindow/CandidateWindowModel.js";
import { InsertPipeline } from "./windows-ime/InsertPipeline/InsertPipeline.js";
import { WindowsImeCore } from "./windows-ime/WindowsImeCore/WindowsImeCore.js";

async function main(): Promise<void> {
  const config = getRuntimeConfig();

  const parser = new PromptParser({
    width: config.defaultWidth,
    height: config.defaultHeight,
    fps: config.defaultFps,
    durationMs: config.defaultDurationMs,
  });
  const cache = new GifCacheStore(config.cacheDir);
  const client = createImageClient(config);
  const gateway = new GenerationGateway(
    parser,
    cache,
    client,
    new FrameComposer(),
    new GifEncoder(),
    new UsageTracker(),
    {
      minFrames: config.imageProvider === "pollinations" ? 1 : 2,
      minPromptLength: config.minPromptLengthForGeneration,
      maxFrames: config.imageProvider === "pollinations" ? 1 : 6,
      semanticThreshold: 0.72,
      providerName: config.imageProvider === "pollinations" ? "pollinations" : "openai",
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

  const composition = process.env.GIF_IME_DEMO_PROMPT ?? "/猫咪跳舞 #anime 512x512 2s 6fps";
  ime.onCompositionUpdate(composition, "rich_text");
  await wait(config.debounceMs + 50);
  await ime.onCtrlEnter();
  const payload = ime.onEnter();
  console.log("Provider:", config.imageProvider, config.openAiApiKey ? "(openai available)" : "(openai missing)");
  console.log("Candidate:", ime.getCandidateSnapshot());
  console.log("Insert payload:", payload);
  console.log("Usage stats:", gateway.getUsageStats());
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

void main();
