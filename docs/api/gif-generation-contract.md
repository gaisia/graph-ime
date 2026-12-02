# GIF 生成 API 合约（MVP）

## GenerateGifRequest
```ts
interface GenerateGifRequest {
  prompt: string;
  style?: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  forceRegenerate?: boolean;
}
```

## GenerateGifResult
```ts
interface GenerateGifResult {
  jobId: string;
  previewImagePath: string;
  gifPath?: string;
  status: "queued" | "generating" | "ready" | "failed";
  source: "cache_exact" | "cache_semantic" | "openai" | "pollinations";
  normalizedPrompt: string;
  failureReason?: string;
}
```

## 行为约束
- `prompt` 必须来自 `/<提示词>` 解析后的内容。
- 当 `forceRegenerate = true` 时跳过缓存命中并直接调用云端。
- 默认先返回首帧，再在后台输出完整 GIF 路径。
- `source` 表示本次候选来源：缓存、OpenAI 或免 key 远程服务。
