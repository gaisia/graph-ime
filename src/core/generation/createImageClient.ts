import type { RuntimeConfig } from "../config/RuntimeConfig.js";
import type { ImageGenerationClientLike } from "../types/contracts.js";
import { OpenAiImageClient } from "./OpenAiImageClient.js";
import { PollinationsImageClient } from "./PollinationsImageClient.js";

export function createImageClient(config: RuntimeConfig): ImageGenerationClientLike {
  if (config.imageProvider === "openai") {
    return createOpenAiClient(config);
  }

  if (config.imageProvider === "pollinations") {
    return createPollinationsClient(config);
  }

  if (config.openAiApiKey) {
    return createOpenAiClient(config);
  }

  return createPollinationsClient(config);
}

function createOpenAiClient(config: RuntimeConfig): OpenAiImageClient {
  if (!config.openAiApiKey) {
    throw new Error("OPENAI_API_KEY is required when GIF_IME_IMAGE_PROVIDER=openai.");
  }
  return new OpenAiImageClient({
    apiKey: config.openAiApiKey,
    model: config.openAiModel,
    maxAttempts: config.retryMaxAttempts,
    baseDelayMs: config.retryBaseDelayMs,
  });
}

function createPollinationsClient(config: RuntimeConfig): PollinationsImageClient {
  return new PollinationsImageClient({
    baseUrl: config.pollinationsBaseUrl,
    model: config.pollinationsModel,
    timeoutMs: config.generationTimeoutMs,
    maxAttempts: config.retryMaxAttempts,
    baseDelayMs: config.retryBaseDelayMs,
  });
}
