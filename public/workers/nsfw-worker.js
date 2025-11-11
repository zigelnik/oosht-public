/**
 * NSFW Detection Web Worker
 * 
 * Handles NSFW image classification in a separate thread to avoid blocking
 * the main React event loop. Uses TensorFlow.js and nsfwjs for classification.
 */

// Detection thresholds
const THRESHOLD = {
  PORN: 0.7,
  SEXY: 0.8,
  HENTAI: 0.7,
};

let model = null;
let modelLoading = false;
let modelReady = false;
const requestQueue = [];
let processingQueue = false;

// Message handler for communication with main thread
self.onmessage = async function(e) {
  const { type, requestId, data } = e.data;

  switch (type) {
    case 'INIT':
      // Initialize model
      initModel().then(() => {
        self.postMessage({ type: 'INIT_COMPLETE', requestId });
      }).catch((error) => {
        self.postMessage({ type: 'INIT_ERROR', requestId, error: error.message });
      });
      break;

    case 'CLASSIFY':
      // Queue classification request
      requestQueue.push({ requestId, imageData: data });
      processQueue();
      break;

    default:
      self.postMessage({ type: 'ERROR', requestId, error: 'Unknown message type' });
  }
};

/**
 * Initialize the NSFW model
 */
async function initModel() {
  if (modelReady && model) {
    return;
  }

  if (modelLoading) {
    // Wait for existing load to complete
    while (modelLoading) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return;
  }

  modelLoading = true;

  try {
    // Import TensorFlow and NSFWJS in worker context
    // Note: These need to be available in the worker - may require bundling
    const tf = await importScripts('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
    
    // Try to load default model first
    try {
      // Use nsfwjs default model
      const nsfw = await import('https://cdn.jsdelivr.net/npm/nsfwjs@4.2.1/dist/nsfwjs.min.js');
      model = await nsfw.load();
      modelReady = true;
    } catch (defaultError) {
      // Fallback: try to load from custom path
      const modelUrl = `${self.location.origin}/models/mobilenet_v2/model.json`;
      try {
        const nsfw = await import('https://cdn.jsdelivr.net/npm/nsfwjs@4.2.1/dist/nsfwjs.min.js');
        model = await nsfw.load(modelUrl, {
          size: 299,
          type: 'graph'
        });
        modelReady = true;
      } catch (customError) {
        throw new Error('Failed to load NSFW model');
      }
    }
  } catch (error) {
    modelReady = false;
    throw error;
  } finally {
    modelLoading = false;
  }
}

/**
 * Process queued classification requests
 */
async function processQueue() {
  if (processingQueue || requestQueue.length === 0) {
    return;
  }

  // Ensure model is ready
  if (!modelReady) {
    try {
      await initModel();
    } catch (error) {
      // Send error for all queued requests
      while (requestQueue.length > 0) {
        const { requestId } = requestQueue.shift();
        self.postMessage({
          type: 'CLASSIFY_ERROR',
          requestId,
          error: 'Model not available'
        });
      }
      return;
    }
  }

  processingQueue = true;

  while (requestQueue.length > 0) {
    const { requestId, imageData } = requestQueue.shift();

    try {
      const result = await classifyImage(imageData);
      self.postMessage({
        type: 'CLASSIFY_RESULT',
        requestId,
        result
      });
    } catch (error) {
      self.postMessage({
        type: 'CLASSIFY_ERROR',
        requestId,
        error: error.message
      });
    }
  }

  processingQueue = false;
}

/**
 * Classify an image for NSFW content
 */
async function classifyImage(imageData) {
  if (!model || !modelReady) {
    throw new Error('Model not ready');
  }

  // Create image element from data URL
  const img = new Image();
  img.crossOrigin = 'anonymous';
  
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = imageData;
    setTimeout(() => reject(new Error('Image load timeout')), 5000);
  });

  // Run classification
  const predictions = await model.classify(img);

  // Check if any problematic categories exceed thresholds
  const isNSFW = predictions.some((prediction) => {
    if (prediction.className === 'Porn' && prediction.probability > THRESHOLD.PORN) {
      return true;
    }
    if (prediction.className === 'Sexy' && prediction.probability > THRESHOLD.SEXY) {
      return true;
    }
    if (prediction.className === 'Hentai' && prediction.probability > THRESHOLD.HENTAI) {
      return true;
    }
    return false;
  });

  return {
    isNSFW,
    predictions
  };
}

