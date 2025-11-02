/**
 * NSFW Image Check Utility
 * 
 * Uses the nsfwjs library based on TensorFlow to detect inappropriate images
 * before they are uploaded to the live feed.
 * 
 * This implementation uses local model files hosted in the /models directory,
 * which should be in the public folder or output directory for production.
 * 
 * ===== MODEL INSTALLATION INSTRUCTIONS =====
 * For Next.js exported sites:
 * 
 * 1. Download the model files from: https://github.com/infinitered/nsfwjs/tree/master/example/nsfw_demo/public/model
 *    - model.json
 *    - group1-shard1of6.bin
 *    - group1-shard2of6.bin
 *    - ... through shard6of6.bin
 * 
 * 2. In your project, create a directory: public/models/
 * 
 * 3. Place all model files in this directory
 * 
 * 4. After building with 'next build && next export':
 *    - Copy the 'models' folder from 'public/' to the 'out/' directory
 *    - Or ensure your deployment process copies the 'public/models' directory to your hosting root
 * 
 * This ensures the model files are accessible at yourdomain.com/models/model.json
 * which matches the path used by this utility.
 */

// Detection configuration
const THRESHOLD = {
  PORN: 0.7,     // High threshold for explicit content
  SEXY: 0.8,     // Higher threshold for suggestive content
  HENTAI: 0.7,   // High threshold for animated explicit content
};

// Local model path - adjust this based on your deployment environment
// Using '/models/model.json' instead of 'models/model.json' (note the leading slash)
// which refers to the root of the public directory in Next.js
const MODEL_PATH = '/models/mobilenet_v2/model.json';

// State variables for the module
let model: any = null;
let modelLoading = false;
let modelAvailable = true;
let modelReady = false;
let modelLoadingPromise: Promise<boolean> | null = null;
let loadAttempts = 0;
const MAX_LOAD_ATTEMPTS = 3;

/**
 * Determine the correct model URL based on the environment
 */
function getModelUrl() {
  // For browsers in both development and production
  if (typeof window !== 'undefined') {
    // Get the origin part of the URL (e.g., https://yoursite.com)
    const origin = window.location.origin;
    
    // For Next.js exported sites, model is at /models/model.json relative to baseUrl
    return `${origin}${MODEL_PATH}`;
  }
  
  // For server-side rendering, use the environment variable if available
  return process.env.NEXT_PUBLIC_BASE_URL 
    ? `${process.env.NEXT_PUBLIC_BASE_URL}${MODEL_PATH}`
    : MODEL_PATH; // Fallback
}

/**
 * Lazy-load the TensorFlow and NSFWJS modules
 * This helps avoid issues with SSR and path problems
 */
async function loadDependencies() {
  try {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      // console.warn('NSFW detection not supported in server environment');
      return { success: false };
    }
    
    // Dynamic imports to avoid build errors and path issues
    const [tf, nsfw] = await Promise.all([
      import('@tensorflow/tfjs').catch(e => {
        // console.error('Failed to load TensorFlow:', e);
        return null;
      }),
      import('nsfwjs').catch(e => {
        // console.error('Failed to load NSFWJS:', e);
        return null;
      })
    ]);
    
    if (!tf || !nsfw) {
      // console.error('Required modules could not be loaded');
      modelAvailable = false;
      return { success: false };
    }
    
    // Attempt to clean up any existing WebGL contexts
    try {
      const engine = tf.engine();
      engine.endScope();
      engine.disposeVariables();
    } catch (e) {
      // console.warn('TensorFlow cleanup failed:', e);
    }
    
    return { 
      success: true,
      tf,
      nsfw
    };
  } catch (error) {
    // console.error('Error loading NSFW detection modules:', error);
    modelAvailable = false;
    return { success: false };
  }
}

/**
 * Initialize the NSFW detection model
 * This should be called on app init to preload the model
 */
export const initNsfwModel = async (): Promise<boolean> => {
  // Return existing promise if model is already loading
  if (modelLoadingPromise) return modelLoadingPromise;
  
  // If model is already loaded and ready, return success
  if (model && modelReady) return true;
  
  // Don't try to load if we've determined it's not available
  if (!modelAvailable || loadAttempts >= MAX_LOAD_ATTEMPTS) {
    return false;
  }
  
  // Set flag to prevent concurrent loading
  modelLoading = true;
  loadAttempts++;
  
  // Create a promise to track the loading process
  modelLoadingPromise = new Promise(async (resolve) => {
    try {
      // Try to load the dependencies
      const deps = await loadDependencies();
      if (!deps.success) {
        modelLoading = false;
        modelAvailable = false;
        modelLoadingPromise = null;
        resolve(false);
        return;
      }
      
      // Always try to load the default model first - it's more reliable
      try {
        // console.log('Loading default NSFW model');
        
        // Set a global error handler to catch and suppress TensorFlow errors
        const originalConsoleError = console.error;
        console.error = function(...args) {
          // Filter out specific TensorFlow errors we want to suppress
          const errorString = args.join(' ');
          if (
            errorString.includes('Cannot read properties of undefined') ||
            errorString.includes('producer') ||
            errorString.includes('tensorflow') ||
            errorString.includes('model loading failed')
          ) {
            // Suppress this error
            return;
          }
          // Pass through other errors
          originalConsoleError.apply(console, args);
        };
        
        // Load the default model with a timeout
        const modelLoadPromise = (deps.nsfw as any).load();
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Model loading timed out')), 15000);
        });
        
        // Wait for the model to load or timeout
        model = await Promise.race([modelLoadPromise, timeoutPromise]);
        
        // Restore the original console.error
        console.error = originalConsoleError;
        
        if (model) {
          // console.log('Default NSFW model loaded successfully');
          modelReady = true;
          modelLoading = false;
          modelLoadingPromise = null;
          resolve(true);
          return;
        }
      } catch (defaultModelError) {
        // console.warn('Failed to load default model:', defaultModelError);
        // Fall through to try custom model
      }
      
      // Try to load custom model as fallback
      try {
        // Get the model URL
        const modelUrl = getModelUrl();
        // console.log('Attempting to load custom NSFW model from: ' + modelUrl);
        
        // Load options
        const options = {
          size: 299,
          type: 'graph',
          requestInit: {
            cache: 'force-cache',
            signal: AbortSignal.timeout(15000) // 15 second timeout
          }
        };
        
        model = await (deps.nsfw as any).load(modelUrl, options);
        // console.log('Custom NSFW model loaded successfully');
        modelReady = true;
      } catch (customModelError) {
        // console.warn('Custom model loading failed:', customModelError);
        modelAvailable = false;
      } finally {
        modelLoading = false;
        modelLoadingPromise = null;
        resolve(modelReady);
      }
    } catch (error) {
      // console.error('Error initializing NSFW detection:', error);
      modelAvailable = false;
      modelReady = false;
      modelLoading = false;
      modelLoadingPromise = null;
      resolve(false);
    }
  });
  
  return modelLoadingPromise;
};

/**
 * Waits for the model to be ready before proceeding
 * This can be used to ensure the model is loaded before doing checks
 * @param maxWaitMs - Maximum time to wait in milliseconds
 * @returns true if model is ready, false otherwise
 */
export const waitForModelReady = async (maxWaitMs = 10000): Promise<boolean> => {
  // If model is already ready, return immediately
  if (modelReady && model) return true;
  
  // If model is not available, don't waste time waiting
  if (!modelAvailable) return false;
  
  // If model is not loading yet, start loading
  if (!modelLoading && !modelLoadingPromise) {
    const initStarted = initNsfwModel();
    if (!initStarted) return false;
  }
  
  // Set a timeout to prevent waiting forever
  const startTime = Date.now();
  
  // Wait for the model to be ready or timeout
  while (Date.now() - startTime < maxWaitMs) {
    if (modelReady && model) return true;
    
    // Wait 100ms before checking again
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  // Timeout reached
  return false;
};

/**
 * Check if an image contains NSFW content
 * @param imageData - Base64 string or Image element to check
 * @returns {Promise<NSFWCheckResult>} - Result of the NSFW check
 */
export interface NSFWCheckResult {
  isNSFW: boolean;
  predictions?: any[];
  error?: string;
}

export const checkImageForNSFW = async (imageData: string | HTMLImageElement): Promise<NSFWCheckResult> => {
  // Ensure model is ready before proceeding
  const isModelReady = await waitForModelReady(2000); // Reduced timeout to 2 seconds
  if (!isModelReady || !model) {
    // console.warn('NSFW check requested but model is not ready');
    return {
      isNSFW: false,
      error: 'NSFW detection model not ready'
    };
  }
  
  try {
    // Temporarily suppress specific TensorFlow errors during this operation
    const originalConsoleError = console.error;
    console.error = function(...args) {
      const errorString = args.join(' ');
      if (
        errorString.includes('Cannot read properties of undefined') ||
        errorString.includes('producer') ||
        errorString.includes('Failed to compile') ||
        errorString.includes('WebGL')
      ) {
        // Suppress this specific TensorFlow error
        console.warn('Suppressed TensorFlow error during image classification');
        return;
      }
      // Pass through other errors
      originalConsoleError.apply(console, args);
    };
    
    // Create an image element if a string was passed
    let imgElement: HTMLImageElement;
    if (typeof imageData === 'string') {
      imgElement = new Image();
      imgElement.crossOrigin = 'anonymous'; // Handle cross-origin images
      imgElement.src = imageData;
      
      // Wait for the image to load with timeout
      await new Promise((resolve, reject) => {
        imgElement.onload = resolve;
        imgElement.onerror = reject;
        setTimeout(reject, 5000, new Error('Image load timeout'));
      });
    } else {
      imgElement = imageData;
    }
    
    // Log dimensions for debugging
    // console.log(`Checking image with dimensions: ${imgElement.width}x${imgElement.height}`);
    
    // Create a canvas that meets the minimum size requirements for the model
    let sourceImg: HTMLImageElement | HTMLCanvasElement = imgElement;
    if (imgElement.width < 100 || imgElement.height < 100) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(299, imgElement.width);
      canvas.height = Math.max(299, imgElement.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
        sourceImg = canvas;
      } else {
        // console.warn('Could not get 2D context from canvas, using original image');
      }
    }
    
    // Run classification with added safety
    let predictions;
    try {
      predictions = await model.classify(sourceImg);
    } catch (classifyError) {
      // console.warn('NSFW classification error:', classifyError);
      // Restore error handler before returning
      console.error = originalConsoleError;
      return {
        isNSFW: false,
        error: 'Classification failed'
      };
    } finally {
      // Always restore original error handler
      console.error = originalConsoleError;
    }
    
    // Log all predictions for debugging
    // console.log('All NSFW predictions:', predictions);
    
    // Check if any problematic categories exceed their thresholds
    const isNSFW = predictions.some((prediction: any) => {
      if (prediction.className === 'Porn' && prediction.probability > THRESHOLD.PORN) {
        // console.log('Porn content detected with probability:', prediction.probability);
        return true;
      }
      if (prediction.className === 'Sexy' && prediction.probability > THRESHOLD.SEXY) {
        // console.log('Sexy content detected with probability:', prediction.probability);
        return true;
      }
      if (prediction.className === 'Hentai' && prediction.probability > THRESHOLD.HENTAI) {
        // console.log('Hentai content detected with probability:', prediction.probability);
        return true;
      }
      return false;
    });
    
    return {
      isNSFW,
      predictions
    };
  } catch (err) {
    // console.error('Error checking image for NSFW content:', err);
    return {
      isNSFW: false,
      error: 'Failed to process image for content safety check'
    };
  }
};

/**
 * Helper function to check a File object for NSFW content
 * @param file - The image file to check
 * @returns {Promise<NSFWCheckResult>} - Result of the NSFW check
 */
export const checkFileForNSFW = async (file: File): Promise<NSFWCheckResult> => {
  // Ensure model is ready before proceeding
  const isModelReady = await waitForModelReady(2000); // Reduced timeout to 2 seconds
  if (!isModelReady || !model) {
    // console.warn('NSFW file check requested but model is not ready');
    return {
      isNSFW: false,
      error: 'NSFW detection model not ready'
    };
  }
  
  try {
    // Convert file to a data URL
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    
    // Use the dataUrl to check the image
    return await checkImageForNSFW(dataUrl);
  } catch (err) {
    // console.error('Error processing file for NSFW check:', err);
    return {
      isNSFW: false,
      error: 'Failed to process image file for content safety check'
    };
  }
};

/**
 * Utility function to check if NSFW model files are available
 * This can be called from development tools to verify model status
 */
export const checkNsfwModelFiles = async (): Promise<{ available: boolean, message: string }> => {
  if (typeof window === 'undefined') {
    return { 
      available: false, 
      message: 'Cannot check model files in server-side environment' 
    };
  }
  
  const modelUrl = getModelUrl();
  try {
    const modelResponse = await fetch(modelUrl, { 
      method: 'HEAD',
      cache: 'no-cache'
    });
    
    if (modelResponse.ok) {
      return {
        available: true,
        message: `Model file confirmed accessible at ${modelUrl}`
      };
    } else {
      return {
        available: false,
        message: `Model file not accessible at ${modelUrl}, status: ${modelResponse.status}`
      };
    }
  } catch (error) {
    return {
      available: false,
      message: `Error checking model file: ${error}`
    };
  }
};

/**
 * Instructions for downloading and installing NSFW model files
 * This can be shown to developers when models are missing
 */
export const getNsfwModelInstallInstructions = (): string => {
  return `
To install NSFW model files:

1. Download the model files from: https://github.com/infinitered/nsfwjs/tree/master/example/nsfw_demo/public/model
   - model.json
   - group1-shard1of6.bin through group1-shard6of6.bin

2. Create directory 'public/models/' in your project

3. Place all model files in this directory

4. OR use MobileNet model instead by placing files in 'public/models/mobilenet_v2/'

5. Restart your development server
`;
};

export const getCurrentModelPath = (): string => {
  return MODEL_PATH;
}; 