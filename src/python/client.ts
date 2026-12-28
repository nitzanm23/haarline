/**
 * HaarLine: the page's side of the Python worker.
 *
 * Each call returns a promise that settles when the worker answers. The worker runs one job at a
 * time, in the order they were sent.
 */

import type { Detection, Job, Pixels, Reply, Request, Versions } from "./protocol";

export interface Applied {
  pixels: Uint8ClampedArray<ArrayBuffer>;
  ms: number;
}

export interface Compared {
  loopMs: number;
  arrayMs: number;
  same: boolean;
}

export interface Detected {
  detection: Detection;
  ms: number;
}

export interface Warmed {
  opencv: string;
  loadMs: number;
}

/** What the page needs from Python, so the page tests can pass a fake one. */
export interface Python {
  readonly ready: Promise<{ versions: Versions; startMs: number }>;
  apply(job: Job): Promise<Applied>;
  compare(job: Job): Promise<Compared>;
  detect(photo: Pixels): Promise<Detected>;
  warm(): Promise<Warmed>;
}

/** The part of Worker the client uses, so tests can pass a fake one. */
export interface WorkerLike {
  postMessage(message: Request, transfer: Transferable[]): void;
  onmessage: ((event: MessageEvent<Reply>) => void) | null;
}

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
};

/** Calls into the Python worker, one job at a time, and resolves each call with its answer. */
export class PythonClient implements Python {
  readonly ready: Promise<{ versions: Versions; startMs: number }>;
  private nextId = 1;
  private pending = new Map<number, Pending>();

  constructor(private worker: WorkerLike) {
    this.ready = new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.kind === "ready") resolve(data);
        else if (data.kind === "failed") reject(new Error(data.message));
        else this.settle(data);
      };
    });
  }

  apply(job: Job): Promise<Applied> {
    return this.send({ kind: "apply", id: this.nextId++, job }, [job.pixels]);
  }

  compare(job: Job): Promise<Compared> {
    return this.send({ kind: "compare", id: this.nextId++, job }, [job.pixels]);
  }

  detect(photo: Pixels): Promise<Detected> {
    return this.send({ kind: "detect", id: this.nextId++, photo }, [photo.pixels]);
  }

  warm(): Promise<Warmed> {
    return this.send({ kind: "warm", id: this.nextId++ }, []);
  }

  private send<T>(request: Request, transfer: Transferable[]): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.pending.set(request.id, { resolve: resolve as (value: unknown) => void, reject });
      this.worker.postMessage(request, transfer);
    });
  }

  private settle(reply: Exclude<Reply, { kind: "ready" | "failed" }>) {
    const waiting = this.pending.get(reply.id);
    if (!waiting) return;
    this.pending.delete(reply.id);
    if (reply.kind === "error") waiting.reject(new Error(reply.message));
    else if (reply.kind === "applied")
      waiting.resolve({ pixels: new Uint8ClampedArray(reply.pixels), ms: reply.ms });
    else if (reply.kind === "compared")
      waiting.resolve({ loopMs: reply.loopMs, arrayMs: reply.arrayMs, same: reply.same });
    else if (reply.kind === "detected")
      waiting.resolve({ detection: reply.detection, ms: reply.ms });
    else waiting.resolve({ opencv: reply.opencv, loadMs: reply.loadMs });
  }
}
