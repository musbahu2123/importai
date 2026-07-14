import { JobRunner } from "./runner";
import Job, { IJobDocument } from "@/models/Job";
import connectDB from "@/lib/db";

export class MongoPollingRunner implements JobRunner {
  private isRunning: boolean = false;
  private intervalMs: number = 30000; // 30 seconds
  private intervalId: NodeJS.Timeout | null = null;
  private onCompleteCallback: ((job: IJobDocument) => void) | null = null;

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log("[JobRunner] Already running");
      return;
    }

    await connectDB();
    this.isRunning = true;

    console.log("[JobRunner] Started polling every", this.intervalMs, "ms");

    this.intervalId = setInterval(async () => {
      await this.poll();
    }, this.intervalMs);

    // Run immediately on start
    await this.poll();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    console.log("[JobRunner] Stopped");
  }

  async enqueue(job: {
    type: string;
    payload: any;
    maxAttempts?: number;
  }): Promise<string> {
    await connectDB();

    const created = await Job.create({
      type: job.type,
      status: "pending",
      payload: job.payload,
      attempts: 0,
      maxAttempts: job.maxAttempts || 3,
      createdAt: new Date(),
    });

    console.log(`[JobRunner] Enqueued job ${created._id}: ${job.type}`);
    return created._id.toString();
  }

  onComplete(callback: (job: IJobDocument) => void): void {
    this.onCompleteCallback = callback;
  }

  private async poll(): Promise<void> {
    if (!this.isRunning) return;

    try {
      // Find pending jobs, oldest first
      const job = await Job.findOneAndUpdate(
        {
          status: "pending",
          attempts: { $lt: "$maxAttempts" }, // Only jobs under max attempts
        },
        {
          status: "running",
          startedAt: new Date(),
          $inc: { attempts: 1 },
        },
        {
          sort: { createdAt: 1 },
          new: true,
        },
      );

      if (!job) return; // No pending jobs

      console.log(`[JobRunner] Processing job ${job._id}: ${job.type}`);

      try {
        const result = await this.processJob(job);

        await Job.findByIdAndUpdate(job._id, {
          status: "completed",
          result,
          completedAt: new Date(),
        });

        console.log(`[JobRunner] Completed job ${job._id}`);

        if (this.onCompleteCallback) {
          this.onCompleteCallback(job);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";

        console.error(`[JobRunner] Failed job ${job._id}:`, errorMessage);

        // Check if we should retry
        if (job.attempts >= job.maxAttempts) {
          await Job.findByIdAndUpdate(job._id, {
            status: "failed",
            error: errorMessage,
            completedAt: new Date(),
          });
        } else {
          // Reset to pending for retry
          await Job.findByIdAndUpdate(job._id, {
            status: "pending",
            error: errorMessage,
          });
        }
      }
    } catch (error) {
      console.error("[JobRunner] Poll error:", error);
    }
  }

  private async processJob(job: IJobDocument): Promise<any> {
    switch (job.type) {
      case "research":
        return await this.processResearchJob(job);

      case "scrape":
        return await this.processScrapeJob(job);

      case "score":
        return await this.processScoreJob(job);

      case "template_run":
        return await this.processTemplateRunJob(job);

      case "notify":
        return await this.processNotifyJob(job);

      default:
        throw new Error(`Unknown job type: ${job.type}`);
    }
  }

  private async processResearchJob(job: IJobDocument): Promise<any> {
    const { keyword, platforms, maxPrice, maxWeightGrams, sessionId } =
      job.payload;

    // Import dynamically to avoid circular dependencies
    const { runResearchAsync } = await import("@/app/api/research/route");

    // This would trigger the research pipeline
    // For now, return placeholder
    return {
      keyword,
      platforms,
      status: "research_triggered",
      sessionId,
    };
  }

  private async processScrapeJob(job: IJobDocument): Promise<any> {
    const { url, platform } = job.payload;

    // Import connector dynamically
    const connector1688 = (await import("@/lib/connectors/1688/connector"))
      .default;

    if (platform === "1688") {
      const html = await connector1688.download(url);
      const listing = await connector1688.extract(html, url);
      return { listing };
    }

    throw new Error(`Platform not supported: ${platform}`);
  }

  private async processScoreJob(job: IJobDocument): Promise<any> {
    const { listingId, weights } = job.payload;

    // Fetch listing, run pipeline scoring
    // Placeholder for now
    return { listingId, scored: true, weights };
  }

  private async processTemplateRunJob(job: IJobDocument): Promise<any> {
    const { templateId } = job.payload;

    // Fetch template, run research with template params
    // Placeholder for now
    return { templateId, executed: true };
  }

  private async processNotifyJob(job: IJobDocument): Promise<any> {
    const { type, message, userId } = job.payload;

    // Send notification (WhatsApp, email, etc.)
    // Placeholder for now
    return { type, message, sent: true };
  }
}

// Singleton instance
let runnerInstance: MongoPollingRunner | null = null;

export function getJobRunner(): MongoPollingRunner {
  if (!runnerInstance) {
    runnerInstance = new MongoPollingRunner();
  }
  return runnerInstance;
}
