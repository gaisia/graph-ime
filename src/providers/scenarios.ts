import type { GenerationSkill, Lane } from "../domain/types.js";

export type ScenarioId = "chat" | "document" | "search" | "code" | "plain";

export type ScenarioProfile = {
  id: ScenarioId;
  label: string;
  hint: string;
  lanes: Lane[];
  skills: GenerationSkill[];
  skillLabels: Partial<Record<GenerationSkill, string>>;
  allowImageCommit: boolean;
  startInEnglish: boolean;
  useCalculator: boolean;
  samples: string[];
};

export const SCENARIOS: readonly ScenarioProfile[] = [
  {
    id: "chat",
    label: "聊天",
    hint: "常用词带出表情，生成贴纸需要点开。",
    lanes: ["text", "graphic", "generation"],
    skills: ["polish", "sticker"],
    skillLabels: { polish: "说得更客气", sticker: "做一张贴纸" },
    allowImageCommit: true,
    startInEnglish: false,
    useCalculator: false,
    samples: ["shoudao", "nihao", "xiexie"],
  },
  {
    id: "document",
    label: "写文档",
    hint: "先打出句子，再在生成里润色、续写或翻译。",
    lanes: ["text", "generation"],
    skills: ["polish", "continue", "translate"],
    skillLabels: {},
    allowImageCommit: false,
    startInEnglish: false,
    useCalculator: false,
    samples: ["womingtiankaihui", "xiangmuyijingwancheng"],
  },
  {
    id: "search",
    label: "搜资料",
    hint: "拼音短语和四则运算都在本地完成。",
    lanes: ["text"],
    skills: [],
    skillLabels: {},
    allowImageCommit: false,
    startInEnglish: false,
    useCalculator: true,
    samples: ["1+2*3", "beijing"],
  },
  {
    id: "code",
    label: "写代码",
    hint: "默认直接输入英文。切到中文后，只给注释准备一句说明。",
    lanes: ["text", "generation"],
    skills: ["continue"],
    skillLabels: { continue: "写说明" },
    allowImageCommit: false,
    startInEnglish: true,
    useCalculator: false,
    samples: ["zhushi", "daima"],
  },
  {
    id: "plain",
    label: "普通",
    hint: "只有拼音。",
    lanes: ["text"],
    skills: [],
    skillLabels: {},
    allowImageCommit: false,
    startInEnglish: false,
    useCalculator: false,
    samples: ["zhongguo"],
  },
];

const byId = new Map(SCENARIOS.map((profile) => [profile.id, profile]));

export function scenarioById(id: ScenarioId): ScenarioProfile {
  const profile = byId.get(id);
  if (!profile) throw new Error(`unknown scenario ${id}`);
  return profile;
}

export const SKILL_LABEL: Record<GenerationSkill, string> = {
  polish: "润色",
  continue: "续写",
  translate: "翻译",
  sticker: "贴纸",
};
