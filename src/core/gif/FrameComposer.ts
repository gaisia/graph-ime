import type { FrameComposerLike } from "../types/contracts.js";

export class FrameComposer implements FrameComposerLike {
  buildFramePrompts(basePrompt: string, frameCount: number): string[] {
    if (frameCount <= 1) {
      return [basePrompt];
    }

    const prompts: string[] = [];
    for (let i = 0; i < frameCount; i += 1) {
      if (i === 0) {
        prompts.push(basePrompt);
        continue;
      }
      prompts.push(
        `${basePrompt}, animated scene frame ${i + 1}/${frameCount}, tiny motion change, keep character consistency`,
      );
    }
    return prompts;
  }
}
