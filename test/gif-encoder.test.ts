import { describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { GifEncoder } from "../src/core/gif/GifEncoder.js";

describe("GifEncoder", () => {
  it("encodes png frames into gif bytes", () => {
    const encoder = new GifEncoder();
    const frameA = createSolidPng(8, 8, [255, 0, 0, 255]);
    const frameB = createSolidPng(8, 8, [0, 255, 0, 255]);

    const gif = encoder.encodePngFrames([frameA, frameB], 6);
    expect(gif.byteLength).toBeGreaterThan(20);
    expect(gif.subarray(0, 6).toString("ascii")).toContain("GIF");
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
