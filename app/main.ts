import { CompositionSession, GraphImeError, projectLane } from "../src/index.js";
import type { GenerationSkill, Lane, LaneItem } from "../src/index.js";
import { evaluateMath } from "../src/providers/calculator.js";
import { createGraphicIndex } from "../src/providers/graphics.js";
import { createPinyinProvider } from "../src/providers/pinyin.js";
import { SCENARIOS, SKILL_LABEL, scenarioById } from "../src/providers/scenarios.js";
import type { ScenarioId, ScenarioProfile } from "../src/providers/scenarios.js";
import { runLocalSkill } from "../src/providers/skills.js";

type ChatMessage = { from: "them" | "me"; text?: string; imageUrl?: string; alt?: string };

const generatedUrls = new Map<string, string>();
const pinyin = createPinyinProvider();
const pictures = createGraphicIndex();

const desk: {
  scenario: ScenarioId;
  english: Record<ScenarioId, boolean>;
  chat: ChatMessage[];
  document: string;
  searchQuery: string;
  searchResult: string;
  code: string;
  plain: string;
  lastCommitted: Record<ScenarioId, string>;
  status: string;
} = {
  scenario: "chat",
  english: { chat: false, document: false, search: false, code: true, plain: false },
  chat: [{ from: "them", text: "明天的会还开吗？材料我放在文档里了。" }],
  document: "项目纪要\n\n本次需要确认会议时间和交付范围。",
  searchQuery: "",
  searchResult: "",
  code: "",
  plain: "",
  lastCommitted: { chat: "", document: "", search: "", code: "", plain: "" },
  status: "",
};

let profile: ScenarioProfile = scenarioById(desk.scenario);

const session = new CompositionSession({
  text: {
    suggest(raw) {
      const text = pinyin.suggest(raw);
      if (!profile.useCalculator) return text;
      const math = evaluateMath(raw);
      if (!math) return text;
      return [{ text: math, reading: raw, score: 2_000_000 }, ...text];
    },
  },
  graphics: {
    lookup(text) {
      if (!profile.lanes.includes("graphic")) return [];
      return pictures.lookup(text);
    },
  },
});

const app = document.querySelector("#app");
if (!app) throw new Error("missing app root");

session.setComposition("shoudao");
window.addEventListener("keydown", onKey);
render();

function onKey(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  if (key === "Tab") {
    event.preventDefault();
    cycleLane();
    render();
    return;
  }
  if (key === "Escape") {
    event.preventDefault();
    session.clear();
    desk.status = "";
    render();
    return;
  }
  if (key === "Backspace") {
    event.preventDefault();
    backspace();
    render();
    return;
  }
  if (key === "ArrowRight" || key === "ArrowLeft") {
    event.preventDefault();
    if (!typingInEnglish() && currentRaw()) session.focusStep(key === "ArrowRight" ? 1 : -1);
    render();
    return;
  }
  if (key === " " || key === "Enter") {
    event.preventDefault();
    if (!typingInEnglish() && currentRaw()) commitFocused();
    else if (key === "Enter" && profile.id === "document") insertText("\n");
    else if (key === " " && typingInEnglish()) insertText(" ");
    render();
    return;
  }
  if (key === "Shift") {
    toggleEnglish();
    render();
    return;
  }
  const punctuation: Record<string, string> = { ",": "，", ".": "。", "?": "？", "!": "！" };
  if (punctuation[key] && !typingInEnglish()) {
    event.preventDefault();
    if (currentRaw()) commitFocused();
    insertText(punctuation[key]);
    render();
    return;
  }
  if (profile.useCalculator && /^[0-9+\-*/().]$/.test(key)) {
    event.preventDefault();
    appendComposition(key);
    render();
    return;
  }
  if (/^[1-9]$/.test(key) && !typingInEnglish() && currentRaw()) {
    event.preventDefault();
    const index = Number(key) - 1;
    if (index < session.current().laneItems.length) {
      focusIndex(index);
      commitFocused();
    }
    render();
    return;
  }
  if (/^[a-z]$/i.test(key)) {
    event.preventDefault();
    if (typingInEnglish()) insertText(key);
    else appendComposition(key.toLowerCase());
    render();
  }
}

function render(): void {
  const snap = session.current();
  const raw = currentRaw();
  const typing = !typingInEnglish();
  const root = el("div", "app");

  const top = el("header", "top");
  const brand = el("div", "brand");
  brand.append(el("div", "mark", "文"));
  const titles = el("div");
  titles.append(el("h1", undefined, "Graph IME"));
  titles.append(el("p", undefined, "试用成品。这是输入界面，还不是 Windows 安装包。"));
  brand.append(titles);
  top.append(brand, el("p", "notice", "使用前请把系统输入法切到英文。"));
  root.append(top);

  const workspace = el("div", "workspace");
  const nav = el("nav", "scenes");
  for (const item of SCENARIOS) {
    const button = el("button", item.id === profile.id ? "active" : undefined);
    button.type = "button";
    button.append(document.createTextNode(item.label), el("small", undefined, item.hint));
    button.addEventListener("click", () => {
      profile = scenarioById(item.id);
      desk.scenario = item.id;
      session.clear();
      session.setLane("text");
      desk.status = "";
      render();
    });
    nav.append(button);
  }

  const sheet = el("section", "sheet");
  const head = el("div", "sheet-head");
  const heading = el("div");
  heading.append(el("h2", undefined, profile.label), el("p", undefined, profile.hint));
  const samples = el("div", "samples");
  samples.append(el("span", undefined, "试一句"));
  for (const sample of profile.samples) {
    const button = el("button", undefined, sample);
    button.type = "button";
    button.addEventListener("click", () => {
      desk.english[profile.id] = false;
      session.setLane("text");
      session.setComposition(sample);
      desk.status = "";
      render();
    });
    samples.append(button);
  }
  head.append(heading, samples);

  const stage = el("div", "stage");
  stage.append(renderStage(raw, typing));

  const ime = el("div", "ime");
  const preedit = el("div", "preedit-line");
  preedit.append(typing && raw ? el("span", "preedit", raw) : el("span", undefined, typing ? "拼音会显示在这里" : "英文直接进入正文"));
  ime.append(preedit);

  const lanes = el("div", "lanes");
  const lang = el("button", typing ? "lang" : "lang active", typing ? "中" : "英");
  lang.type = "button";
  lang.addEventListener("click", () => {
    toggleEnglish();
    render();
  });
  lanes.append(lang);
  for (const lane of profile.lanes) {
    const button = el("button", snap.activeLane === lane ? "lane active" : "lane", laneLabel(lane));
    button.type = "button";
    button.addEventListener("click", () => {
      session.setLane(lane);
      render();
    });
    lanes.append(button);
  }
  ime.append(lanes);

  const items = snap.laneItems;
  if (snap.activeLane === "generation") {
    const skills = el("div", "skills");
    for (const skill of profile.skills) {
      const button = el("button", "skill", profile.skillLabels[skill] ?? SKILL_LABEL[skill]);
      button.type = "button";
      button.disabled = anchorText().length === 0;
      button.addEventListener("click", () => {
        runSkill(skill);
        render();
      });
      skills.append(button);
    }
    ime.append(skills);
  }
  ime.append(renderCandidates(items, snap.focusedId));
  ime.append(el("p", "help", typing ? "数字键选词 · 空格上屏 · Tab 切换通道 · Esc 清空" : "现在直接输入英文。点「中」或按 Shift 改回拼音。"));
  ime.append(el("p", "status", desk.status || (snap.graph.coverage === "complete" ? "词表、表情和生成都在本机，不会上传。" : snap.graph.limitations.join(" "))));

  sheet.append(head, stage, ime);
  workspace.append(nav, sheet);
  root.append(workspace);
  app?.replaceChildren(root);
}

function renderStage(raw: string, typing: boolean): HTMLElement {
  if (profile.id === "chat") {
    const thread = el("div", "thread");
    for (const message of desk.chat) {
      const bubble = el("div", `bubble ${message.from}`);
      if (message.imageUrl) bubble.append(stickerCard(message.alt || "贴纸"));
      else if (message.text) bubble.append(el("div", undefined, message.text));
      thread.append(bubble);
    }
    const composer = el("div", "composer");
    composer.append(document.createTextNode("我说："));
    if (typing && raw) composer.append(el("span", "preedit", raw));
    thread.append(composer);
    return thread;
  }
  if (profile.id === "document" || profile.id === "plain") {
    const paper = el("div", "paper");
    paper.append(document.createTextNode(profile.id === "document" ? desk.document : desk.plain));
    if (typing && raw) paper.append(el("span", "preedit", raw));
    return paper;
  }
  if (profile.id === "search") {
    const wrap = el("div");
    const query = el("div", "query");
    query.append(document.createTextNode(desk.searchQuery));
    if (typing && raw) query.append(el("span", "preedit", raw));
    wrap.append(query);
    if (desk.searchResult) wrap.append(el("div", "result", desk.searchResult));
    return wrap;
  }
  const code = el("div", "code");
  code.append(document.createTextNode("function greet(name) {\n  // "));
  code.append(document.createTextNode(desk.code));
  if (typing && raw) code.append(el("span", "preedit", raw));
  code.append(document.createTextNode("\n  return name;\n}"));
  return code;
}

function renderCandidates(items: LaneItem[], focusedId: string | null): HTMLElement {
  const row = el("div", "candidates");
  if (items.length === 0) {
    row.append(el("span", "detail", "这一通道还没有候选"));
    return row;
  }
  items.forEach((item, index) => {
    const button = el("button", item.id === focusedId ? "candidate selected" : "candidate");
    button.type = "button";
    button.append(el("span", "index", String(index + 1)));
    const node = session.current().graph.nodes.find((candidate) => candidate.id === item.id);
    if (node?.kind === "graphic" && node.graphicKind === "emoji") button.append(el("span", "emoji", node.altText));
    if (node?.kind === "graphic" && node.graphicKind !== "emoji") button.append(stickerCard(node.altText));
    if (node?.kind === "generation" && node.status === "ready" && node.output.type === "image") {
      button.append(stickerCard(node.output.label));
    }
    button.append(el("span", undefined, item.label));
    if (item.lane === "generation" && item.detail) button.append(el("span", "detail", item.detail));
    button.addEventListener("click", () => {
      focusIndex(index);
      commitFocused();
      render();
    });
    row.append(button);
  });
  return row;
}

function runSkill(skill: GenerationSkill): void {
  const anchor = anchorText();
  if (!anchor) {
    desk.status = "先输入要处理的文字";
    return;
  }
  if (!currentRaw()) session.setComposition(anchor);
  const prompt = profile.id === "code" && skill === "continue" ? `说明：${anchor}` : anchor;
  let staged;
  try {
    staged = session.stageGeneration(skill, prompt);
  } catch (error) {
    desk.status = error instanceof GraphImeError ? "现在不能生成" : "生成没有开始";
    return;
  }
  const pending = [...staged.graph.nodes].reverse().find((node) => node.kind === "generation" && node.status === "pending");
  if (!pending || pending.kind !== "generation") return;
  const result = runLocalSkill(skill, prompt);
  if (!result.ok) {
    session.failGeneration(pending.requestId, result.reason);
    desk.status = result.reason;
    return;
  }
  if (result.svg && result.output.type === "image") rememberSvg(result.output.source, result.svg);
  session.fulfillGeneration(pending.requestId, result.output);
  desk.status = "结果在生成通道里，按 Enter 上屏";
}

function commitFocused(): void {
  const raw = currentRaw();
  const items = session.current().laneItems;
  if (items.length === 0 && raw) {
    insertText(raw);
    session.clear();
    desk.status = "";
    return;
  }
  try {
    const result = session.commitFocused();
    if (result.payload.type === "image") {
      const url = profile.allowImageCommit ? viewUrl(result.payload.source) : null;
      if (url) insertImage(url, result.payload.altText);
      else insertText(result.payload.altText);
    } else if (profile.useCalculator && evaluateMath(raw) === result.payload.text) {
      desk.searchQuery = raw;
      desk.searchResult = `计算结果 ${result.payload.text}`;
    } else {
      insertText(result.payload.text);
    }
    desk.status = "";
  } catch (error) {
    desk.status = error instanceof GraphImeError && error.code === "generation_not_ready" ? "这个结果还不能上屏" : "没有可上屏的内容";
  }
}

function insertText(text: string): void {
  desk.lastCommitted[profile.id] = text;
  if (profile.id === "chat") desk.chat.push({ from: "me", text });
  else if (profile.id === "document") desk.document += text;
  else if (profile.id === "search") {
    desk.searchQuery = text;
    desk.searchResult = `本地词条 ${text}`;
  } else if (profile.id === "code") desk.code += text;
  else desk.plain += text;
}

function insertImage(url: string, alt: string): void {
  desk.lastCommitted[profile.id] = alt;
  if (profile.id !== "chat") {
    insertText(alt);
    return;
  }
  desk.chat.push({ from: "me", imageUrl: url, alt, text: alt });
}

function backspace(): void {
  const raw = currentRaw();
  if (!typingInEnglish() && raw) {
    session.setComposition(raw.slice(0, -1));
    return;
  }
  if (profile.id === "chat") {
    const last = desk.chat.at(-1);
    if (last?.from === "me" && last.text) {
      last.text = last.text.slice(0, -1);
      if (!last.text && !last.imageUrl) desk.chat.pop();
    }
  } else if (profile.id === "document") desk.document = desk.document.slice(0, -1);
  else if (profile.id === "search") {
    desk.searchQuery = desk.searchQuery.slice(0, -1);
    desk.searchResult = "";
  } else if (profile.id === "code") desk.code = desk.code.slice(0, -1);
  else desk.plain = desk.plain.slice(0, -1);
}

function appendComposition(next: string): void {
  try {
    session.setComposition(currentRaw() + next);
    desk.status = "";
  } catch (error) {
    desk.status = error instanceof GraphImeError ? "编码太长了" : "无法更新编码";
  }
}

function toggleEnglish(): void {
  if (currentRaw()) return;
  desk.english[profile.id] = !desk.english[profile.id];
  desk.status = desk.english[profile.id] ? "已切换为直接输入英文" : "已切换为拼音";
}

function cycleLane(): void {
  const lanes = profile.lanes;
  const index = lanes.indexOf(session.current().activeLane);
  session.setLane(lanes[(index + 1) % lanes.length] ?? "text");
}

function focusIndex(index: number): void {
  const length = session.current().laneItems.length;
  if (index < 0 || index >= length) return;
  let guard = 0;
  while (session.current().laneItems.findIndex((item) => item.id === session.current().focusedId) !== index && guard < length) {
    session.focusStep(1);
    guard += 1;
  }
}

function anchorText(): string {
  const snap = session.current();
  if (currentRaw()) {
    if (snap.activeLane === "text") {
      const focused = snap.laneItems.find((item) => item.id === snap.focusedId);
      if (focused) return focused.label;
    }
    const first = projectLane(snap.graph, "text")[0]?.label;
    if (first) return first;
  }
  return desk.lastCommitted[profile.id];
}

function currentRaw(): string {
  const node = session.current().graph.nodes.find((item) => item.kind === "composition");
  return node?.kind === "composition" ? node.raw : "";
}

function typingInEnglish(): boolean {
  return desk.english[profile.id];
}

function laneLabel(lane: Lane): string {
  if (lane === "text") return "文字";
  if (lane === "graphic") return "图形";
  return "生成";
}

function stickerCard(label: string): HTMLElement {
  return el("div", "sticker-card", label);
}

function viewUrl(source: string): string | null {
  const generated = generatedUrls.get(source);
  if (generated) return generated;
  if (/^stickers\/[a-z0-9-]+\.svg$/.test(source)) return new URL(source, document.baseURI).href;
  return null;
}

function rememberSvg(source: string, svg: string): void {
  const previous = generatedUrls.get(source);
  if (previous) URL.revokeObjectURL(previous);
  generatedUrls.set(source, URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })));
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
