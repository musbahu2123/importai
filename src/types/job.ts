export interface IJob {
  _id: string;
  type: "research" | "scrape" | "score" | "notify" | "template_run";
  status: "pending" | "running" | "completed" | "failed";
  payload: any;
  result?: any;
  error?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}
