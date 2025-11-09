/**
 * Upload queue manager
 * Handles concurrent upload limits and queue processing
 */

export interface UploadItem {
  id: string;
  file: File;
  eventId: string;
  contentType: string;
  onProgress?: (progress: number) => void;
  onComplete?: (url: string) => void;
  onError?: (error: Error) => void;
  abortController?: AbortController;
}

export interface UploadStatus {
  id: string;
  status: 'queued' | 'uploading' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  error?: Error;
}

type UploadFunction = (
  file: File,
  eventId: string,
  contentType: string,
  onProgress?: (progress: number) => void,
  abortSignal?: AbortSignal
) => Promise<string>;

class UploadQueue {
  private queue: UploadItem[] = [];
  private activeUploads: Map<string, UploadItem> = new Map();
  private maxConcurrent = 2;
  private uploadFn: UploadFunction;
  private statusListeners: Map<string, (status: UploadStatus) => void> = new Map();

  constructor(uploadFn: UploadFunction, maxConcurrent = 2) {
    this.uploadFn = uploadFn;
    this.maxConcurrent = maxConcurrent;
  }

  /**
   * Add an upload to the queue
   */
  addUpload(item: Omit<UploadItem, 'id'>): string {
    const id = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const uploadItem: UploadItem = {
      ...item,
      id,
      abortController: new AbortController(),
    };

    this.queue.push(uploadItem);
    this.notifyStatus(id, { id, status: 'queued', progress: 0 });
    this.processQueue();

    return id;
  }

  /**
   * Process the queue (start uploads up to maxConcurrent)
   */
  private async processQueue() {
    // Don't process if we're at max capacity
    if (this.activeUploads.size >= this.maxConcurrent) {
      return;
    }

    // Don't process if queue is empty
    if (this.queue.length === 0) {
      return;
    }

    // Start next upload
    const item = this.queue.shift();
    if (!item) return;

    this.activeUploads.set(item.id, item);
    this.notifyStatus(item.id, { id: item.id, status: 'uploading', progress: 0 });

    // Start upload
    this.uploadItem(item).finally(() => {
      this.activeUploads.delete(item.id);
      // Process next item in queue
      this.processQueue();
    });
  }

  /**
   * Upload a single item
   */
  private async uploadItem(item: UploadItem) {
    try {
      const url = await this.uploadFn(
        item.file,
        item.eventId,
        item.contentType,
        (progress) => {
          this.notifyStatus(item.id, {
            id: item.id,
            status: 'uploading',
            progress,
          });
          if (item.onProgress) {
            item.onProgress(progress);
          }
        },
        item.abortController?.signal
      );

      this.notifyStatus(item.id, {
        id: item.id,
        status: 'completed',
        progress: 100,
      });

      if (item.onComplete) {
        item.onComplete(url);
      }
    } catch (error: any) {
      if (error.name === 'AbortError' || item.abortController?.signal.aborted) {
        this.notifyStatus(item.id, {
          id: item.id,
          status: 'cancelled',
          progress: 0,
        });
      } else {
        const err = error instanceof Error ? error : new Error(String(error));
        this.notifyStatus(item.id, {
          id: item.id,
          status: 'failed',
          progress: 0,
          error: err,
        });
        if (item.onError) {
          item.onError(err);
        }
      }
    }
  }

  /**
   * Cancel an upload
   */
  cancelUpload(id: string): boolean {
    // Check active uploads
    const activeItem = this.activeUploads.get(id);
    if (activeItem) {
      activeItem.abortController?.abort();
      this.activeUploads.delete(id);
      this.notifyStatus(id, {
        id,
        status: 'cancelled',
        progress: 0,
      });
      this.processQueue(); // Process next item
      return true;
    }

    // Check queue
    const queueIndex = this.queue.findIndex((item) => item.id === id);
    if (queueIndex !== -1) {
      this.queue.splice(queueIndex, 1);
      this.notifyStatus(id, {
        id,
        status: 'cancelled',
        progress: 0,
      });
      return true;
    }

    return false;
  }

  /**
   * Clear all pending uploads
   */
  clearQueue(): void {
    // Cancel all active uploads
    for (const item of this.activeUploads.values()) {
      item.abortController?.abort();
    }
    this.activeUploads.clear();

    // Clear queue
    for (const item of this.queue) {
      this.notifyStatus(item.id, {
        id: item.id,
        status: 'cancelled',
        progress: 0,
      });
    }
    this.queue = [];
  }

  /**
   * Get upload status
   */
  getStatus(id: string): UploadStatus | null {
    // Check active uploads
    const activeItem = this.activeUploads.get(id);
    if (activeItem) {
      return { id, status: 'uploading', progress: 0 };
    }

    // Check queue
    const queuedItem = this.queue.find((item) => item.id === id);
    if (queuedItem) {
      return { id, status: 'queued', progress: 0 };
    }

    return null;
  }

  /**
   * Get all active upload IDs
   */
  getActiveUploadIds(): string[] {
    return Array.from(this.activeUploads.keys());
  }

  /**
   * Subscribe to status updates
   */
  onStatusUpdate(id: string, callback: (status: UploadStatus) => void): () => void {
    this.statusListeners.set(`${id}_${Date.now()}`, callback);
    return () => {
      // Remove listener (simplified - in production, use proper cleanup)
      for (const [key, cb] of this.statusListeners.entries()) {
        if (cb === callback) {
          this.statusListeners.delete(key);
        }
      }
    };
  }

  /**
   * Notify status listeners
   */
  private notifyStatus(id: string, status: UploadStatus) {
    for (const callback of this.statusListeners.values()) {
      try {
        callback(status);
      } catch (error) {
        console.error('Error in status listener:', error);
      }
    }
  }
}

// Export singleton instance (will be initialized with upload function)
let uploadQueueInstance: UploadQueue | null = null;

export function initializeUploadQueue(
  uploadFn: UploadFunction,
  maxConcurrent = 2
): UploadQueue {
  uploadQueueInstance = new UploadQueue(uploadFn, maxConcurrent);
  return uploadQueueInstance;
}

export function getUploadQueue(): UploadQueue {
  if (!uploadQueueInstance) {
    throw new Error('Upload queue not initialized. Call initializeUploadQueue first.');
  }
  return uploadQueueInstance;
}

