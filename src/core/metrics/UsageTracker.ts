export interface UsageStats {
  totalRequests: number;
  cacheExactHits: number;
  cacheSemanticHits: number;
  cloudCalls: number;
  cancelledRequests: number;
  failedRequests: number;
  estimatedSavedTokens: number;
}

export class UsageTracker {
  private totalRequests = 0;
  private cacheExactHits = 0;
  private cacheSemanticHits = 0;
  private cloudCalls = 0;
  private cancelledRequests = 0;
  private failedRequests = 0;
  private estimatedSavedTokens = 0;

  constructor(private readonly averageTokensPerGeneration = 180) {}

  recordRequest(): void {
    this.totalRequests += 1;
  }

  recordCacheExactHit(): void {
    this.cacheExactHits += 1;
    this.estimatedSavedTokens += this.averageTokensPerGeneration;
  }

  recordCacheSemanticHit(): void {
    this.cacheSemanticHits += 1;
    this.estimatedSavedTokens += this.averageTokensPerGeneration;
  }

  recordCloudCall(): void {
    this.cloudCalls += 1;
  }

  recordCancelledRequest(): void {
    this.cancelledRequests += 1;
  }

  recordFailedRequest(): void {
    this.failedRequests += 1;
  }

  getStats(): UsageStats {
    return {
      totalRequests: this.totalRequests,
      cacheExactHits: this.cacheExactHits,
      cacheSemanticHits: this.cacheSemanticHits,
      cloudCalls: this.cloudCalls,
      cancelledRequests: this.cancelledRequests,
      failedRequests: this.failedRequests,
      estimatedSavedTokens: this.estimatedSavedTokens,
    };
  }
}
