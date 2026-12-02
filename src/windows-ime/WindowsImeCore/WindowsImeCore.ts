import { GenerationGateway } from "../../core/generation/GenerationGateway.js";
import { CandidateWindowModel } from "../CandidateWindow/CandidateWindowModel.js";
import {
  InsertPipeline,
  type InsertPayload,
  type InsertTargetType,
} from "../InsertPipeline/InsertPipeline.js";

export class WindowsImeCore {
  private pendingTimer: NodeJS.Timeout | undefined;
  private latestComposition = "";
  private latestTarget: InsertTargetType = "plain_text";

  constructor(
    private readonly gateway: GenerationGateway,
    private readonly candidateWindow: CandidateWindowModel,
    private readonly insertPipeline: InsertPipeline,
    private readonly debounceMs = 400,
  ) {}

  onCompositionUpdate(composition: string, target: InsertTargetType): void {
    this.latestComposition = composition;
    this.latestTarget = target;

    if (!composition.startsWith("/")) {
      this.clearPendingTimer();
      this.candidateWindow.reset();
      return;
    }

    this.candidateWindow.setStatus("searching_cache", "正在检查缓存…");
    this.clearPendingTimer();
    this.pendingTimer = setTimeout(() => {
      void this.triggerGeneration(false);
    }, this.debounceMs);
  }

  async onCtrlEnter(): Promise<void> {
    if (!this.latestComposition.startsWith("/")) {
      return;
    }
    this.clearPendingTimer();
    await this.triggerGeneration(true);
  }

  onEsc(): void {
    this.clearPendingTimer();
    this.candidateWindow.reset();
  }

  onEnter(): InsertPayload | null {
    const snapshot = this.candidateWindow.getSnapshot();
    if (snapshot.status !== "ready" || !snapshot.latestResult) {
      return null;
    }
    return this.insertPipeline.buildPayload(snapshot.latestResult, this.latestTarget);
  }

  getCandidateSnapshot() {
    return this.candidateWindow.getSnapshot();
  }

  private async triggerGeneration(forceRegenerate: boolean): Promise<void> {
    this.candidateWindow.setStatus("generating_preview", "正在生成首帧…");
    const result = await this.gateway.generateFromComposition(
      this.latestComposition,
      forceRegenerate,
    );
    if (!result) {
      this.candidateWindow.reset();
      return;
    }

    if (result.status === "failed") {
      this.candidateWindow.setFailed(result.failureReason ?? "生成失败");
      return;
    }

    this.candidateWindow.setStatus("generating_gif", "正在合成 GIF…");
    this.candidateWindow.setReady(result);
  }

  private clearPendingTimer(): void {
    if (!this.pendingTimer) {
      return;
    }
    clearTimeout(this.pendingTimer);
    this.pendingTimer = undefined;
  }
}
