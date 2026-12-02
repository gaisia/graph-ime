import { describe, expect, it } from "vitest";
import { PromptParser, normalizePrompt } from "../src/core/prompt/PromptParser.js";
describe("PromptParser", () => {
    const parser = new PromptParser({
        width: 512,
        height: 512,
        fps: 6,
        durationMs: 1200,
    });
    it("parses slash prompt with options", () => {
        const parsed = parser.parseSlashInput("/猫咪跳舞 #anime 640x480 2s 8fps");
        expect(parsed).not.toBeNull();
        expect(parsed?.prompt).toBe("猫咪跳舞");
        expect(parsed?.style).toBe("anime");
        expect(parsed?.width).toBe(640);
        expect(parsed?.height).toBe(480);
        expect(parsed?.durationMs).toBe(2000);
        expect(parsed?.fps).toBe(8);
    });
    it("returns null for non slash input", () => {
        expect(parser.parseSlashInput("猫咪跳舞")).toBeNull();
    });
    it("normalizes punctuation and whitespace", () => {
        expect(normalizePrompt("  Cat，  Dancing！  ")).toBe("cat dancing");
    });
});
