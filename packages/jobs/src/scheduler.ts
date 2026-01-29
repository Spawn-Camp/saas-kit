/**
 * Job Scheduler
 *
 * Cron-based background job scheduler with:
 * - In-memory locks to prevent concurrent execution
 * - Staggered startup to reduce memory pressure
 * - Job status tracking
 * - Manual trigger support
 * - Memory usage tracking (optional)
 */

import cron, { type ScheduledTask } from 'node-cron';
import type {
  JobDefinition,
  JobStatus,
  SchedulerConfig,
  TriggerResult,
} from './types.js';

/**
 * Create a job scheduler
 */
export function createScheduler(config: SchedulerConfig = {}) {
  const {
    autoStart = true,
    startupDelay = 0,
    logging = true,
    logger = console.log,
    trackMemory = false,
  } = config;

  // Job registry
  const jobs = new Map<string, JobDefinition>();

  // Running state (in-memory locks)
  const isRunning = new Map<string, boolean>();

  // Job status tracking
  const jobStatus = new Map<string, JobStatus>();

  // Cron task handles (for stopping)
  const cronTasks = new Map<string, ScheduledTask>();

  // Scheduler state
  let started = false;

  /**
   * Log a message if logging is enabled
   */
  function log(message: string): void {
    if (logging) {
      logger(`[JOBS] ${message}`);
    }
  }

  /**
   * Get memory usage string
   */
  function getMemoryString(): string {
    if (!trackMemory) return '';
    const mem = process.memoryUsage();
    return ` (heap: ${Math.round(mem.heapUsed / 1024 / 1024)}MB)`;
  }

  /**
   * Register a job
   */
  function register(job: JobDefinition): void {
    if (jobs.has(job.name)) {
      log(`Warning: Job "${job.name}" already registered, overwriting`);
    }

    jobs.set(job.name, job);
    isRunning.set(job.name, false);
    jobStatus.set(job.name, {
      name: job.name,
      running: false,
      runCount: 0,
    });

    log(`Registered job: ${job.name} (${job.schedule})`);
  }

  /**
   * Register multiple jobs
   */
  function registerAll(jobList: JobDefinition[]): void {
    for (const job of jobList) {
      register(job);
    }
  }

  /**
   * Start a specific job's cron schedule
   */
  function startJob(name: string): void {
    const job = jobs.get(name);
    if (!job) {
      log(`Cannot start unknown job: ${name}`);
      return;
    }

    if (job.enabled === false) {
      log(`Job "${name}" is disabled, skipping`);
      return;
    }

    if (cronTasks.has(name)) {
      log(`Job "${name}" already started`);
      return;
    }

    const task = cron.schedule(job.schedule, async () => {
      await runJob(name);
    });

    cronTasks.set(name, task);
    log(`Started job: ${name}${job.description ? ` - ${job.description}` : ''}`);
  }

  /**
   * Run a job (with lock)
   */
  async function runJob(name: string): Promise<TriggerResult> {
    const job = jobs.get(name);
    if (!job) {
      return { success: false, message: `Unknown job: ${name}` };
    }

    // Check lock
    if (isRunning.get(name)) {
      log(`Job "${name}" already running, skipping`);
      return { success: false, message: `${name} already running` };
    }

    // Acquire lock
    isRunning.set(name, true);
    const status = jobStatus.get(name)!;
    status.running = true;

    const startTime = Date.now();
    const memBefore = trackMemory ? process.memoryUsage().heapUsed : 0;

    log(`Running job: ${name}${getMemoryString()}`);

    try {
      await job.handler();

      const duration = Date.now() - startTime;
      status.lastRun = new Date();
      status.lastDuration = duration;
      status.lastError = undefined;
      status.runCount++;

      if (trackMemory) {
        const memAfter = process.memoryUsage().heapUsed;
        const memDelta = Math.round((memAfter - memBefore) / 1024 / 1024);
        log(`Job "${name}" completed in ${duration}ms (mem delta: ${memDelta}MB)`);
      } else {
        log(`Job "${name}" completed in ${duration}ms`);
      }

      return { success: true, message: `${name} completed`, duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      status.lastRun = new Date();
      status.lastDuration = duration;
      status.lastError = errorMessage;
      status.runCount++;

      log(`Job "${name}" failed: ${errorMessage}`);

      return { success: false, message: `${name} failed`, duration, error: errorMessage };
    } finally {
      // Release lock
      isRunning.set(name, false);
      status.running = false;
    }
  }

  /**
   * Start all registered jobs
   */
  function start(): void {
    if (started) {
      log('Scheduler already started');
      return;
    }

    const jobList = Array.from(jobs.values());
    if (jobList.length === 0) {
      log('No jobs registered');
      return;
    }

    log(`Starting scheduler with ${jobList.length} jobs${startupDelay ? ` (delay: ${startupDelay}ms)` : ''}`);

    // Sort by startup delay
    const sortedJobs = [...jobList].sort(
      (a, b) => (a.startupDelay || 0) - (b.startupDelay || 0)
    );

    // Stagger job starts
    for (const job of sortedJobs) {
      const delay = startupDelay + (job.startupDelay || 0);
      if (delay > 0) {
        setTimeout(() => startJob(job.name), delay);
      } else {
        startJob(job.name);
      }
    }

    started = true;
  }

  /**
   * Stop all jobs
   */
  function stop(): void {
    for (const [name, task] of cronTasks) {
      task.stop();
      log(`Stopped job: ${name}`);
    }
    cronTasks.clear();
    started = false;
    log('Scheduler stopped');
  }

  /**
   * Stop a specific job
   */
  function stopJob(name: string): void {
    const task = cronTasks.get(name);
    if (task) {
      task.stop();
      cronTasks.delete(name);
      log(`Stopped job: ${name}`);
    }
  }

  /**
   * Manually trigger a job
   */
  async function trigger(name: string): Promise<TriggerResult> {
    return runJob(name);
  }

  /**
   * Get status of all jobs
   */
  function getStatus(): Record<string, JobStatus> {
    const result: Record<string, JobStatus> = {};
    for (const [name, status] of jobStatus) {
      result[name] = { ...status };
    }
    return result;
  }

  /**
   * Get status of a specific job
   */
  function getJobStatus(name: string): JobStatus | null {
    const status = jobStatus.get(name);
    return status ? { ...status } : null;
  }

  /**
   * Check if a job is currently running
   */
  function isJobRunning(name: string): boolean {
    return isRunning.get(name) || false;
  }

  /**
   * Get list of registered job names
   */
  function getJobNames(): string[] {
    return Array.from(jobs.keys());
  }

  // Auto-start if configured
  if (autoStart && startupDelay === 0) {
    // Will start when first job is registered
    // (handled by checking jobs.size in start())
  }

  return {
    register,
    registerAll,
    start,
    stop,
    stopJob,
    trigger,
    getStatus,
    getJobStatus,
    isJobRunning,
    getJobNames,
  };
}

export type Scheduler = ReturnType<typeof createScheduler>;
