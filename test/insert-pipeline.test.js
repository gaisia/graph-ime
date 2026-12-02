import { describe, expect, it } from "vitest";
import { InsertPipeline } from "../src/windows-ime/InsertPipeline/InsertPipeline.js";
describe("InsertPipeline", () => {
    const result = {
        jobId: "1",
        previewImagePath: "/tmp/a.png",
        gifPath: "/tmp/a.gif",
        status: "ready",
        source: "openai",
        normalizedPrompt: "cat dancing",
    };
    it("inserts gif path for rich text target", () => {
        const pipeline = new InsertPipeline();
        const payload = pipeline.buildPayload(result, "rich_text");
        expect(payload).toEqual({
            type: "gif",
            content: "/tmp/a.gif",
        });
    });
    it("falls back to URL for plain text target", () => {
        const pipeline = new InsertPipeline({
            plainTextFallbackBaseUrl: "https://gif.example.com",
        });
        const payload = pipeline.buildPayload(result, "plain_text");
        expect(payload).toEqual({
            type: "text",
            content: "https://gif.example.com/a.gif",
        });
    });
});
