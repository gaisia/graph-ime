import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { GifCacheStore } from "../src/core/cache/GifCacheStore.js";
const tempDirs = [];
afterEach(async () => {
    for (const dir of tempDirs.splice(0, tempDirs.length)) {
        await rm(dir, { recursive: true, force: true });
    }
});
describe("GifCacheStore", () => {
    it("returns exact hit by normalized key", async () => {
        const dir = await mkdtemp(path.join(os.tmpdir(), "gif-cache-exact-"));
        tempDirs.push(dir);
        const store = new GifCacheStore(dir);
        await store.init();
        const key = store.buildCacheKey({
            prompt: "Cat Dance",
            style: "anime",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
        });
        await store.upsert({
            key,
            prompt: "Cat Dance",
            normalizedPrompt: "cat dance",
            style: "anime",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
            previewImagePath: "/tmp/a.png",
            gifPath: "/tmp/a.gif",
            createdAt: new Date().toISOString(),
            lastUsedAt: new Date().toISOString(),
        });
        const hit = store.getExact({
            prompt: "  cat   dance ",
            style: "anime",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
        });
        expect(hit?.gifPath).toBe("/tmp/a.gif");
    });
    it("returns semantic hit when prompt tokens are close", async () => {
        const dir = await mkdtemp(path.join(os.tmpdir(), "gif-cache-semantic-"));
        tempDirs.push(dir);
        const store = new GifCacheStore(dir);
        await store.init();
        const key = store.buildCacheKey({
            prompt: "cat dancing party",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
        });
        await store.upsert({
            key,
            prompt: "cat dancing party",
            normalizedPrompt: "cat dancing party",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
            previewImagePath: "/tmp/b.png",
            gifPath: "/tmp/b.gif",
            createdAt: new Date().toISOString(),
            lastUsedAt: new Date().toISOString(),
        });
        const hit = store.findSemantic({
            prompt: "party cat dancing",
            width: 512,
            height: 512,
            fps: 6,
            durationMs: 1200,
        }, 0.6);
        expect(hit?.gifPath).toBe("/tmp/b.gif");
    });
});
