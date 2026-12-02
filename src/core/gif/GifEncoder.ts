import { GIFEncoder, applyPalette, quantize } from "gifenc/dist/gifenc.esm.js";
import { PNG } from "pngjs";
import type { GifEncoderLike } from "../types/contracts.js";

interface DecodedFrame {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export class GifEncoder implements GifEncoderLike {
  encodePngFrames(pngBuffers: Buffer[], fps: number): Buffer {
    if (pngBuffers.length === 0) {
      throw new Error("Cannot encode GIF without at least one frame.");
    }

    const frames = pngBuffers.map((buffer) => decodePng(buffer));
    assertSameDimensions(frames);
    const delay = Math.max(20, Math.round(1000 / Math.max(1, fps)));

    const encoder = GIFEncoder();
    for (const frame of frames) {
      const palette = quantize(frame.rgba, 256);
      const index = applyPalette(frame.rgba, palette);
      encoder.writeFrame(index, frame.width, frame.height, { palette, delay });
    }
    encoder.finish();

    return Buffer.from(encoder.bytesView());
  }
}

function decodePng(buffer: Buffer): DecodedFrame {
  const decoded = PNG.sync.read(buffer);
  return {
    width: decoded.width,
    height: decoded.height,
    rgba: decoded.data,
  };
}

function assertSameDimensions(frames: DecodedFrame[]): void {
  const [first] = frames;
  for (const frame of frames) {
    if (frame.width !== first.width || frame.height !== first.height) {
      throw new Error("All frames must have identical dimensions.");
    }
  }
}
