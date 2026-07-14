export interface JobRunner {
  start(): Promise<void>;
  stop(): Promise<void>;
  enqueue(job: {
    type: string;
    payload: any;
    maxAttempts?: number;
  }): Promise<string>;
  onComplete(callback: (job: any) => void): void;
}
