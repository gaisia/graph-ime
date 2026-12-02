import { describe, expect, it } from "vitest";
import { createImageClient } from "../src/core/generation/createImageClient.js";
import { OpenAiImageClient } from "../src/core/generation/OpenAiImageClient.js";
import { PollinationsImageClient } from "../src/core/generation/PollinationsImageClient.js";
import type { RuntimeConfig } from "../src/core/config/RuntimeConfig.js";

describe("createImageClient", () => {
  it("uses pollinations when provider=auto and OpenAI key missing", () => {
    const client = createImageClient(makeConfig({ imageProvider: "auto", openAiApiKey: undefined }));
    expect(client).toBeInstanceOf(PollinationsImageClient);
  });

  it("uses OpenAI when provider=auto and key exists", () => {
    const client = createImageClient(makeConfig({ imageProvider: "auto", openAiApiKey: "sk-available" }));
    expect(client).toBeInstanceOf(OpenAiImageClient);
  });

  it("throws when provider=openai and key missing", () => {
    expect(() =>
      createImageClient(makeConfig({ imageProvider: "openai", openAiApiKey: undefined })),
    ).toThrow("OPENAI_API_KEY is required");
  });

  it("uses pollinations when explicitly requested", () => {
    const client = createImageClient(makeConfig({ imageProvider: "pollinations" }));
    expect(client).toBeInstanceOf(PollinationsImageClient);
  });
});

function makeConfig(patch: Partial<RuntimeConfig>): RuntimeConfig {
  return {
    imageProvider: "auto",
    openAiApiKey: "sk-any",
    openAiModel: "gpt-image-1",
    pollinationsBaseUrl: "https://image.pollinations.ai",
    pollinationsModel: "turbo",
    cacheDir: ".cache/gif-ime",
    gifOutputDir: ".cache/gif-ime/output",
    defaultWidth: 512,
    defaultHeight: 512,
    defaultFps: 6,
    defaultDurationMs: 1200,
    minPromptLengthForGeneration: 2,
    debounceMs: 400,
    retryMaxAttempts: 3,
    retryBaseDelayMs: 300,
    generationTimeoutMs: 45000,
    plainTextFallbackBaseUrl: undefined,
    ...patch,
  };
}
