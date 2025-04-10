/**
 * NSFW Image Check Utility
 * 
 * Uses the nsfwjs library based on TensorFlow to detect inappropriate images
 * before they are uploaded to the live feed.
 */

// Import libraries dynamically to prevent build errors
let nsfwjs: any = null;
let tf: any = null;

// Flag to track if module imports failed
let importsFailed = false;

// Try to import the required libraries
try {
  // Dynamic imports to avoid build errors
  const loadDependencies = async () => {
    try {
      nsfwjs = await import('nsfwjs');
      tf = await import('@tensorflow/tfjs');
    } catch (error) {
      console.error('Failed to import NSFW detection dependencies:', error);
      importsFailed = true;
    }
  };
  
  // Initialize dependencies loading
  loadDependencies();
} catch (error) {
  console.error('Failed to set up NSFW detection:', error);
  importsFailed = true;
}

// Threshold probabilities for different NSFW categories
const THRESHOLD = {
  PORN: 0.7,     // High threshold for explicit content
  SEXY: 0.8,     // Higher threshold for suggestive content
  HENTAI: 0.7,   // High threshold for animated explicit content
};

// The model reference that will be loaded once and reused
let model: any = null;

/**
 * Initialize the NSFW detection model
 * This should be called on app init to preload the model
 */
export const initNsfwModel = async (): Promise<void> => {
  try {
    // If imports failed or model is already loaded, don't attempt to load
    if (importsFailed || model) return;
    
    // Ensure dependencies are loaded
    if (!nsfwjs) {
      console.warn('NSFW detection modules not available');
      return;
    }
    
    // Load model from the default path
    model = await nsfwjs.load();
    console.log('NSFW detection model loaded successfully');
  } catch (err) {
    console.error('Failed to load NSFW detection model:', err);
    importsFailed = true;
  }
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
  try {
    // If imports failed, return a safe result without checking
    if (importsFailed) {
      return {
        isNSFW: false,
        error: 'NSFW detection is disabled'
      };
    }
    
    // Initialize model if not already loaded
    if (!model) {
      await initNsfwModel();
    }
    
    // If model failed to load, return a safe result
    if (!model) {
      return {
        isNSFW: false,
        error: 'NSFW detection model unavailable'
      };
    }
    
    // Create an image element if a string was passed
    let imgElement: HTMLImageElement;
    if (typeof imageData === 'string') {
      imgElement = new Image();
      imgElement.src = imageData;
      // Wait for the image to load
      await new Promise((resolve) => {
        imgElement.onload = resolve;
      });
    } else {
      imgElement = imageData;
    }
    
    // Run prediction on the image
    const predictions = await model.classify(imgElement);
    
    // Check if any problematic categories exceed their thresholds
    const isNSFW = predictions.some((prediction: any) => {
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
  } catch (err) {
    console.error('Error checking image for NSFW content:', err);
    return {
      isNSFW: false, // Default to false on error to not block images unnecessarily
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
  try {
    // If imports failed, return a safe result without checking
    if (importsFailed) {
      return {
        isNSFW: false,
        error: 'NSFW detection is disabled'
      };
    }
    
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
    console.error('Error processing file for NSFW check:', err);
    return {
      isNSFW: false,
      error: 'Failed to process image file for content safety check'
    };
  }
}; 