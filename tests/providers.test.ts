import assert from "node:assert/strict";
import test from "node:test";
import { evaluateMath, withCalculator } from "../src/providers/calculator.js";
import { createGraphicIndex } from "../src/providers/graphics.js";
import { createPinyinProvider, suggestPinyin } from "../src/providers/pinyin.js";
import { SCENARIOS, scenarioById } from "../src/providers/scenarios.js";
import { makeSticker, runLocalSkill } from "../src/providers/skills.js";
import { CompositionSession } from "../src/session/compositionSession.js";

test("ranks a full word ahead of its first character", () => {
  const [first, second] = suggestPinyin("nihao");
  assert.equal(first?.text, "你好");
  assert.equal(second?.text === "你" || second?.text === "你号", true);
});

test("keeps the common homophone ahead of the rare one", () => {
  const result = suggestPinyin("shoudao").map((item) => item.text);
  assert.equal(result[0], "收到");
  assert.ok(result.indexOf("受到") > 0);
});

test("joins words into a sentence", () => {
  assert.equal(suggestPinyin("womingtiankaihui")[0]?.text, "我明天开会");
  assert.equal(suggestPinyin("xiangmuyijingwancheng")[0]?.text, "项目已经完成");
  assert.equal(suggestPinyin("womenmeiyouwenti")[0]?.text, "我们没有问题");
  assert.equal(suggestPinyin("qingchashouyoujian")[0]?.text, "请查收邮件");
  assert.equal(suggestPinyin("zhegefangankeyi")[0]?.text, "这个方案可以");
});

test("accepts uppercase and an apostrophe", () => {
  assert.equal(suggestPinyin("NIHAO")[0]?.text, "你好");
  assert.equal(suggestPinyin("xi'an")[0]?.text, "西安");
});

test("evaluates local arithmetic without calling eval", () => {
  assert.equal(evaluateMath("1+2*3"), "7");
  assert.equal(evaluateMath("(1+2)*3"), "9");
  assert.equal(evaluateMath("-2+3"), "1");
  assert.equal(evaluateMath("1/0"), null);
  assert.equal(evaluateMath("nihao"), null);
  assert.equal(evaluateMath("1;1"), null);
  const mixed = withCalculator(createPinyinProvider(), true).suggest("1+2*3");
  assert.equal(mixed[0]?.text, "7");
});

test("session uses the sentence as the focused candidate", () => {
  const session = new CompositionSession({
    text: createPinyinProvider(),
    graphics: createGraphicIndex(),
  });
  const snapshot = session.setComposition("womingtiankaihui");
  assert.equal(snapshot.laneItems[0]?.label, "我明天开会");
});

test("graphics stay on local paths", () => {
  const assets = createGraphicIndex().lookup("收到");
  assert.equal(assets[0]?.altText, "✅");
  assert.equal(assets[1]?.source, "stickers/shoudao.svg");
  assert.equal(createGraphicIndex().lookup("未知").length, 0);
});

test("local skills polish, translate, and refuse unknown sentences", () => {
  const polished = runLocalSkill("polish", "收到");
  assert.equal(polished.ok, true);
  if (polished.ok && polished.output.type === "text") assert.equal(polished.output.text, "已收到，请知悉。");
  const translated = runLocalSkill("translate", "我明天开会");
  assert.equal(translated.ok, true);
  if (translated.ok && translated.output.type === "text") {
    assert.equal(translated.output.text, "I tomorrow have a meeting");
  }
  const missing = runLocalSkill("translate", "量子纠缠");
  assert.equal(missing.ok, false);
  const sticker = makeSticker("<收到>");
  assert.match(sticker.output.source, /^generated\/s[0-9a-f]+\.svg$/);
  assert.match(sticker.svg, /&lt;收到&gt;/);
});

test("scenarios expose different tools", () => {
  assert.equal(scenarioById("chat").allowImageCommit, true);
  assert.deepEqual(scenarioById("plain").lanes, ["text"]);
  assert.equal(scenarioById("search").useCalculator, true);
  assert.equal(scenarioById("code").startInEnglish, true);
  assert.equal(scenarioById("document").skills.includes("translate"), true);
  assert.equal(SCENARIOS.length, 5);
});
