export interface RuntimeConfig {
  openAiApiKey?: string;
  openAiModel: string;
  cacheDir: string;
  gifOutputDir: string;
  defaultWidth: number;
  defaultHeight: number;
  defaultFps: number;
  defaultDurationMs: number;
  minPromptLengthForGeneration: number;
  debounceMs: number;
  retryMaxAttempts: number;
  retryBaseDelayMs: number;
  plainTextFallbackBaseUrl?: string;
}

export function getRuntimeConfig(env: NodeJS.ProcessEnv = process.env): RuntimeConfig {
  return {
    openAiApiKey: env.OPENAI_API_KEY,
    openAiModel: env.OPENAI_IMAGE_MODEL ?? "gpt-image-1",
    cacheDir: env.GIF_IME_CACHE_DIR ?? ".cache/gif-ime",
    gifOutputDir: env.GIF_IME_OUTPUT_DIR ?? ".cache/gif-ime/output",
    defaultWidth: parseNumber(env.GIF_IME_DEFAULT_WIDTH, 512),
    defaultHeight: parseNumber(env.GIF_IME_DEFAULT_HEIGHT, 512),
    defaultFps: parseNumber(env.GIF_IME_DEFAULT_FPS, 6),
    defaultDurationMs: parseNumber(env.GIF_IME_DEFAULT_DURATION_MS, 1200),
    minPromptLengthForGeneration: parseNumber(env.GIF_IME_MIN_PROMPT_LEN, 2),
    debounceMs: parseNumber(env.GIF_IME_DEBOUNCE_MS, 400),
    retryMaxAttempts: parseNumber(env.GIF_IME_RETRY_MAX_ATTEMPTS, 3),
    retryBaseDelayMs: parseNumber(env.GIF_IME_RETRY_BASE_DELAY_MS, 300),
    plainTextFallbackBaseUrl: env.GIF_IME_TEXT_FALLBACK_BASE_URL,
  };
}

function parseNumber(raw: string | undefined, fallback: number): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}
