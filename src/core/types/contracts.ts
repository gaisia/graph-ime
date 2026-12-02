export type GenerationStatus = "queued" | "generating" | "ready" | "failed";
export type GenerationSource = "cache_exact" | "cache_semantic" | "openai";

export interface GenerateGifRequest {
  prompt: string;
  style?: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  forceRegenerate?: boolean;
}

export interface GenerateGifResult {
  jobId: string;
  previewImagePath: string;
  gifPath?: string;
  status: GenerationStatus;
  source: GenerationSource;
  normalizedPrompt: string;
  failureReason?: string;
}

export interface ParsedSlashPrompt {
  originalInput: string;
  prompt: string;
  normalizedPrompt: string;
  style?: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
}

export interface ImageGenerationOutput {
  pngBuffer: Buffer;
  revisedPrompt?: string;
}

export interface OpenAiImageClientLike {
  generateImage(prompt: string, width: number, height: number): Promise<ImageGenerationOutput>;
}

export interface FrameComposerLike {
  buildFramePrompts(basePrompt: string, frameCount: number): string[];
}

export interface GifEncoderLike {
  encodePngFrames(pngBuffers: Buffer[], fps: number): Buffer;
}
