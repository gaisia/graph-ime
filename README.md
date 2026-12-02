# graph-ime

Windows 实时 GIF 输入法（MVP）代码仓，支持通过 `/<提示词>` 触发 GIF 生成，并优先复用缓存以降低 token 消耗。

## 主要能力
- `/提示词` 触发 GIF 模式（示例：`/猫咪跳舞 #anime 512x512 2s 6fps`）。
- L1（内存）+ L2（磁盘）+ L3（语义近似）缓存优先命中。
- OpenAI 图像生成（首帧 + 补帧）与 GIF 合成。
- 插入策略：富文本优先插入 GIF，纯文本回退为链接或占位文本。

## 目录
- `docs/architecture/windows-ime-mvp.md`：MVP 规格与状态机。
- `docs/api/gif-generation-contract.md`：生成接口合约。
- `src/core/*`：提示词解析、缓存、生成网关、GIF 编码、指标统计。
- `src/windows-ime/*`：Windows 输入法骨架（候选窗模型与插入策略）。

## 本地运行
```bash
npm install
npm test
```

## Demo（需配置 OpenAI Key）
```bash
cp .env.example .env
# 编辑 .env 填入 OPENAI_API_KEY
npm run dev:demo
```

## 免 Key 运行效果演示（Mock 实时流）
```bash
npm run demo:mock
```

运行后会在 `/opt/cursor/artifacts/mock-ime-demo/` 生成：
- `walkthrough.log`：完整运行过程日志。
- `walkthrough_summary.json`：缓存命中与插入结果汇总。
- `step*_*.gif`：演示产生的 GIF 文件。
