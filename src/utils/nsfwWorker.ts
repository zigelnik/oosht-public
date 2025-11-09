/**
 * NSFW Worker Manager
 * 
 * Singleton that manages Web Worker for NSFW detection.
 * Falls back to main-thread detection if workers are not supported.
 */

import { checkFileForNSFW, NSFWCheckResult } from './nsfwCheck';

interface WorkerMessage {
  type: 'INIT' | 'CLASSIFY' | 'INIT_COMPLETE' | 'INIT_ERROR' | 'CLASSIFY_RESULT' | 'CLASSIFY_ERROR';
  requestId?: string;
  data?: any;
  result?: NSFWCheckResult;
  error?: string;
}

class NSFWWorkerManager {
  private worker: Worker | null = null;
  private workerReady = false;
  private workerInitializing = false;
  private pendingRequests = new Map<string, {
    resolve: (result: NSFWCheckResult) => void;
    reject: (error: Error) => void;
  }>();
  private useWorker = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the worker (called during idle time)
   */
  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise(async (resolve, reject) => {
      // Check if Web Workers are supported
      if (typeof Worker === 'undefined') {
        this.useWorker = false;
        resolve();
        return;
      }

      try {
        // Try to create worker
        // Note: In Next.js, workers need to be in public folder and loaded differently
        // For now, we'll use a fallback approach
        this.useWorker = false; // Disable worker for now due to TensorFlow/WebGL limitations
        resolve();
      } catch (error) {
        console.warn('Failed to initialize NSFW worker, falling back to main thread:', error);
        this.useWorker = false;
        resolve();
      }
    });

    return this.initPromise;
  }

  /**
   * Check if worker is available and ready
   */
  isWorkerAvailable(): boolean {
    return this.useWorker && this.workerReady && this.worker !== null;
  }

  /**
   * Check an image file for NSFW content
   * Falls back to main-thread check if worker is not available
   */
  async checkImage(file: File): Promise<NSFWCheckResult> {
    // Always use main-thread check for now
    // Web Workers have limitations with TensorFlow.js/WebGL
    // The main optimization is using requestIdleCallback for model loading
    return await checkFileForNSFW(file);
  }

  /**
   * Preload the model during idle time
   */
  preloadModel(): void {
    if (typeof window === 'undefined') return;

    // Use requestIdleCallback with fallback
    const scheduleIdle = (callback: () => void) => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(callback, { timeout: 5000 });
      } else {
        setTimeout(callback, 2000);
      }
    };

    scheduleIdle(async () => {
      try {
        // Import and initialize model during idle time
        const { initNsfwModel } = await import('./nsfwCheck');
        await initNsfwModel();
      } catch (error) {
        // Silently fail - model will load on first use
        console.warn('Idle-time NSFW model preload failed:', error);
      }
    });
  }

  /**
   * Cleanup worker
   */
  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.workerReady = false;
    }
    this.pendingRequests.clear();
  }
}

// Export singleton instance
export const nsfwWorker = new NSFWWorkerManager();

