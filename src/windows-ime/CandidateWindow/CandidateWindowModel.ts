import type { GenerateGifResult } from "../../core/types/contracts.js";

export type CandidateStatus =
  | "idle"
  | "searching_cache"
  | "generating_preview"
  | "generating_gif"
  | "ready"
  | "failed";

export interface CandidateWindowSnapshot {
  status: CandidateStatus;
  hintText: string;
  latestResult?: GenerateGifResult;
  lastError?: string;
}

export class CandidateWindowModel {
  private snapshot: CandidateWindowSnapshot = {
    status: "idle",
    hintText: "输入 /提示词 生成 GIF",
  };

  setStatus(status: CandidateStatus, hintText?: string): void {
    this.snapshot = {
      ...this.snapshot,
      status,
      hintText: hintText ?? this.snapshot.hintText,
      lastError: status === "failed" ? this.snapshot.lastError : undefined,
    };
  }

  setReady(result: GenerateGifResult): void {
    this.snapshot = {
      status: "ready",
      hintText: "回车插入，Ctrl+回车强制重生",
      latestResult: result,
      lastError: undefined,
    };
  }

  setFailed(error: string): void {
    this.snapshot = {
      ...this.snapshot,
      status: "failed",
      hintText: "生成失败，按回车重试",
      lastError: error,
    };
  }

  reset(): void {
    this.snapshot = {
      status: "idle",
      hintText: "输入 /提示词 生成 GIF",
      latestResult: undefined,
      lastError: undefined,
    };
  }

  getSnapshot(): CandidateWindowSnapshot {
    return this.snapshot;
  }
}
