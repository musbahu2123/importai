import mongoose, { Schema, Document } from "mongoose";
import { IJob } from "@/types";

interface IJobDocument extends IJob, Document {}

const JobSchema = new Schema<IJobDocument>({
  type: {
    type: String,
    required: true,
    enum: ["research", "scrape", "score", "notify", "template_run"],
    index: true,
  },

  status: {
    type: String,
    required: true,
    enum: ["pending", "running", "completed", "failed"],
    default: "pending",
    index: true,
  },

  payload: {
    type: Schema.Types.Mixed,
    required: true,
  },

  result: {
    type: Schema.Types.Mixed,
  },

  error: {
    type: String,
  },

  attempts: {
    type: Number,
    default: 0,
    min: 0,
  },

  maxAttempts: {
    type: Number,
    default: 3,
    min: 1,
  },

  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },

  startedAt: {
    type: Date,
  },

  completedAt: {
    type: Date,
  },
});

// Compound indexes for job queue polling
JobSchema.index({ status: 1, createdAt: 1 });
JobSchema.index({ status: 1, type: 1, createdAt: 1 });

const Job =
  mongoose.models.Job || mongoose.model<IJobDocument>("Job", JobSchema);

export default Job;

// Helper functions

export async function createJob(
  type: string,
  payload: any,
  maxAttempts?: number,
): Promise<IJobDocument> {
  return Job.create({
    type,
    status: "pending",
    payload,
    attempts: 0,
    maxAttempts: maxAttempts || 3,
    createdAt: new Date(),
  });
}

export async function getPendingJobs(
  limit: number = 10,
): Promise<IJobDocument[]> {
  return Job.find({ status: "pending" })
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();
}

export async function claimJob(jobId: string): Promise<IJobDocument | null> {
  return Job.findOneAndUpdate(
    { _id: jobId, status: "pending" },
    { status: "running", startedAt: new Date(), $inc: { attempts: 1 } },
    { new: true },
  );
}

export async function completeJob(jobId: string, result: any): Promise<void> {
  await Job.findByIdAndUpdate(jobId, {
    status: "completed",
    result,
    completedAt: new Date(),
  });
}

export async function failJob(jobId: string, error: string): Promise<void> {
  const job = await Job.findById(jobId).lean();
  if (!job) return;

  if (job.attempts >= job.maxAttempts) {
    // Final failure
    await Job.findByIdAndUpdate(jobId, {
      status: "failed",
      error,
      completedAt: new Date(),
    });
  } else {
    // Retry
    await Job.findByIdAndUpdate(jobId, {
      status: "pending",
      error,
    });
  }
}

export async function getJobStats(): Promise<{
  pending: number;
  running: number;
  completed: number;
  failed: number;
}> {
  const [pending, running, completed, failed] = await Promise.all([
    Job.countDocuments({ status: "pending" }),
    Job.countDocuments({ status: "running" }),
    Job.countDocuments({ status: "completed" }),
    Job.countDocuments({ status: "failed" }),
  ]);

  return { pending, running, completed, failed };
}
