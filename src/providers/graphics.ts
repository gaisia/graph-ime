import type { GraphicAsset, GraphicIndex } from "../domain/types.js";

const table = new Map<string, GraphicAsset[]>([
  [
    "收到",
    [
      { kind: "emoji", id: "ok", label: "好的", source: "glyph", altText: "✅" },
      {
        kind: "sticker",
        id: "shoudao",
        label: "收到贴纸",
        source: "stickers/shoudao.svg",
        altText: "收到",
      },
    ],
  ],
  ["你好", [{ kind: "emoji", id: "wave", label: "打招呼", source: "glyph", altText: "👋" }]],
  ["谢谢", [{ kind: "emoji", id: "thanks", label: "感谢", source: "glyph", altText: "🙏" }]],
  ["好的", [{ kind: "emoji", id: "ok-hand", label: "好的", source: "glyph", altText: "👌" }]],
  ["开会", [{ kind: "emoji", id: "meet", label: "会议", source: "glyph", altText: "📅" }]],
]);

export function createGraphicIndex(): GraphicIndex {
  return {
    lookup(text: string): GraphicAsset[] {
      return table.get(text) ?? [];
    },
  };
}
