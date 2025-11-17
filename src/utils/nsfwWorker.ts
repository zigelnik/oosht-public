/**
 * NSFW Detection Manager
 * 
 * Singleton that manages NSFW image detection.
 * Currently uses main-thread detection due to TensorFlow.js/WebGL limitations
 * with Web Workers. The manager provides a clean API and handles model preloading
 * during idle time for better performance.
 */

import { checkFileForNSFW, NSFWCheckResult } from './nsfwCheck';

class NSFWWorkerManager {
  /**
   * Check an image file for NSFW content
   * Uses main-thread detection (Web Workers disabled due to TensorFlow.js/WebGL limitations)
   */
  async checkImage(file: File): Promise<NSFWCheckResult> {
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
   * Cleanup (no-op since we're not using workers)
   */
  terminate(): void {
    // No cleanup needed for main-thread detection
  }
}

// Export singleton instance
export const nsfwWorker = new NSFWWorkerManager();
