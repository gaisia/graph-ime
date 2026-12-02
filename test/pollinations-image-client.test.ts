import { afterEach, describe, expect, it, vi } from "vitest";
import { PNG } from "pngjs";
import { PollinationsImageClient } from "../src/core/generation/PollinationsImageClient.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PollinationsImageClient", () => {
  it("downloads and converts remote image into PNG bytes", async () => {
    const sourcePng = createSolidPng(8, 8, [120, 140, 180, 255]);
    const fetchMock = vi.fn(async () => {
      return new Response(sourcePng, {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new PollinationsImageClient({
      baseUrl: "https://image.pollinations.ai",
      model: "turbo",
      timeoutMs: 1_000,
    });
    const result = await client.generateImage("cat jumping on bike seat", 8, 8);
    const decoded = PNG.sync.read(result.pngBuffer);

    expect(decoded.width).toBe(8);
    expect(decoded.height).toBe(8);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws when remote service responds with non-200", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response("bad gateway", {
        status: 502,
        statusText: "Bad Gateway",
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const client = new PollinationsImageClient({
      baseUrl: "https://image.pollinations.ai",
      model: "turbo",
      timeoutMs: 1_000,
    });

    await expect(client.generateImage("cat jumping on bike seat", 8, 8)).rejects.toThrow(
      "Pollinations request failed",
    );
  });
});

function createSolidPng(
  width: number,
  height: number,
  rgba: [number, number, number, number],
): Buffer {
  const png = new PNG({ width, height });
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    png.data[idx] = rgba[0];
    png.data[idx + 1] = rgba[1];
    png.data[idx + 2] = rgba[2];
    png.data[idx + 3] = rgba[3];
  }
  return PNG.sync.write(png);
}
