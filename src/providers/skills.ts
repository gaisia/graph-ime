import type { GenerationOutput, GenerationSkill } from "../domain/types.js";

const POLISH: ReadonlyArray<readonly [string, string]> = [
  ["我明天开会", "我明天会准时参加会议。"],
  ["项目已经完成", "该项目已经完成，可以进入验收。"],
  ["我们没有问题", "我们这边没有问题。"],
  ["请查收邮件", "请查收邮件，如有遗漏请告诉我。"],
  ["这个方案可以", "这个方案可行，建议按此推进。"],
  ["收到", "已收到，请知悉。"],
  ["你好", "您好。"],
  ["谢谢", "谢谢，这件事我来跟进。"],
];

const GLOSS: Readonly<Record<string, string>> = {
  我们: "we",
  你们: "you",
  他们: "they",
  明天: "tomorrow",
  今天: "today",
  昨天: "yesterday",
  开会: "have a meeting",
  会议: "the meeting",
  项目: "the project",
  已经: "already",
  完成: "is done",
  没有: "have no",
  问题: "problem",
  这个: "this",
  方案: "plan",
  可以: "works",
  请: "please",
  查收: "check",
  邮件: "the mail",
  你好: "hello",
  谢谢: "thanks",
  收到: "received",
  中国: "China",
  北京: "Beijing",
  我: "I",
  你: "you",
};

const glossKeys = Object.keys(GLOSS).sort((a, b) => b.length - a.length);

export type LocalSkillResult =
  | { ok: true; output: GenerationOutput; svg?: string }
  | { ok: false; reason: string };

export function runLocalSkill(skill: GenerationSkill, prompt: string): LocalSkillResult {
  const text = prompt.trim();
  if (!text) return { ok: false, reason: "没有可处理的文字" };
  if (skill === "polish") return { ok: true, output: { type: "text", text: polish(text) } };
  if (skill === "continue") return { ok: true, output: { type: "text", text: continueText(text) } };
  if (skill === "translate") {
    const translated = translate(text);
    if (!translated) return { ok: false, reason: "本地词表没有这句的译文" };
    return { ok: true, output: { type: "text", text: translated } };
  }
  const sticker = makeSticker(text);
  return { ok: true, output: sticker.output, svg: sticker.svg };
}

export function makeSticker(label: string): { output: Extract<GenerationOutput, { type: "image" }>; svg: string } {
  const text = label.trim().slice(0, 8) || "表情";
  const source = `generated/s${hash(text)}.svg`;
  return {
    output: { type: "image", source, altText: text, label: text },
    svg: stickerSvg(text),
  };
}

function polish(text: string): string {
  const known = POLISH.find(([from]) => from === text);
  if (known) return known[1];
  const softened = text.replaceAll("我觉得", "我认为").replaceAll("但是", "不过");
  return /[。！？]$/.test(softened) ? softened : `${softened}。`;
}

function continueText(text: string): string {
  if (text.startsWith("说明：")) return endSentence(text);
  if (text.includes("会") || text.includes("开会")) return endSentence(`${stripEnd(text)}，请大家提前五分钟到场`);
  if (text.includes("项目")) return endSentence(`${stripEnd(text)}，下一步是确认负责人和交付时间`);
  return endSentence(`${stripEnd(text)}，下一步是确认负责人和时间`);
}

function translate(text: string): string | null {
  const source = text.replace(/[。！？，、\s]/g, "");
  const parts: string[] = [];
  let index = 0;
  while (index < source.length) {
    const key = glossKeys.find((item) => source.startsWith(item, index));
    if (!key) return null;
    const gloss = GLOSS[key];
    if (!gloss) return null;
    parts.push(gloss);
    index += key.length;
  }
  return parts.join(" ");
}

function stripEnd(text: string): string {
  return text.replace(/[。！？]$/u, "");
}

function endSentence(text: string): string {
  return /[。！？]$/.test(text) ? text : `${text}。`;
}

function stickerSvg(text: string): string {
  const safe = escapeXml(text);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">
  <rect width="240" height="160" rx="18" fill="#145c4a"/>
  <text x="120" y="92" text-anchor="middle" font-size="32" fill="#fbfaf6" font-family="Microsoft YaHei, WenQuanYi Micro Hei, sans-serif">${safe}</text>
</svg>`;
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&apos;";
  });
}

function hash(text: string): string {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0;
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(16);
}
