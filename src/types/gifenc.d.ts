declare module "gifenc" {
  export interface GifEncoderInstance {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      opts?: {
        palette?: number[][];
        delay?: number;
        repeat?: number;
      },
    ): void;
    finish(): void;
    bytesView(): Uint8Array;
  }

  function GIFEncoder(): GifEncoderInstance;
  function quantize(
    rgba: Uint8Array,
    maxColors?: number,
  ): number[][];
  function applyPalette(
    rgba: Uint8Array,
    palette: number[][],
    format?: "rgb565",
  ): Uint8Array;

  const gifencModule: {
    GIFEncoder: typeof GIFEncoder;
    quantize: typeof quantize;
    applyPalette: typeof applyPalette;
  };

  export default gifencModule;
}
