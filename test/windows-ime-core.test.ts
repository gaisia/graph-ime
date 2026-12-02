import { describe, expect, it } from "vitest";
import { CandidateWindowModel } from "../src/windows-ime/CandidateWindow/CandidateWindowModel.js";
import { InsertPipeline } from "../src/windows-ime/InsertPipeline/InsertPipeline.js";
import { WindowsImeCore } from "../src/windows-ime/WindowsImeCore/WindowsImeCore.js";
import type { GenerateGifResult } from "../src/core/types/contracts.js";

describe("WindowsImeCore", () => {
  it("resets candidate window for non slash input", () => {
    const gateway = new FakeGateway();
    const core = new WindowsImeCore(
      gateway as never,
      new CandidateWindowModel(),
      new InsertPipeline(),
      1,
    );

    core.onCompositionUpdate("hello", "plain_text");
    expect(core.getCandidateSnapshot().status).toBe("idle");
  });

  it("inserts payload after generation", async () => {
    const gateway = new FakeGateway();
    const core = new WindowsImeCore(
      gateway as never,
      new CandidateWindowModel(),
      new InsertPipeline({
        plainTextFallbackBaseUrl: "https://gif.example.com",
      }),
      1,
    );

    core.onCompositionUpdate("/cat dancing", "plain_text");
    await wait(5);
    const payload = core.onEnter();
    expect(payload?.type).toBe("text");
    expect(payload?.content).toBe("https://gif.example.com/cat.gif");
  });
});

class FakeGateway {
  async generateFromComposition(): Promise<GenerateGifResult> {
    return {
      jobId: "demo",
      previewImagePath: "/tmp/cat.png",
      gifPath: "/tmp/cat.gif",
      status: "ready",
      source: "openai",
      normalizedPrompt: "cat dancing",
    };
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
