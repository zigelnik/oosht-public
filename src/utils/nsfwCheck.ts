/**
 * NSFW Image Check Utility
 * 
 * Uses the nsfwjs library based on TensorFlow to detect inappropriate images
 * before they are uploaded to the live feed.
 */

// Detection configuration
const THRESHOLD = {
  PORN: 0.7,     // High threshold for explicit content
  SEXY: 0.8,     // Higher threshold for suggestive content
  HENTAI: 0.7,   // High threshold for animated explicit content
};

// State variables for the module
let model: any = null;
let modelLoading = false;
let modelAvailable = true;

// Safety flag to prevent retrying failed imports
let importAttempted = false;

/**
 * Lazy-load the TensorFlow and NSFWJS modules
 * This helps avoid issues with SSR and path problems
 */
async function loadDependencies() {
  // Don't attempt to load if we've already tried and failed
  if (importAttempted) {
    return { success: false };
  }
  
  importAttempted = true;
  
  try {
    // Check if we're in a browser environment
    if (typeof window === 'undefined') {
      console.warn('NSFW detection not supported in server environment');
      return { success: false };
    }
    
    // Dynamic imports to avoid build errors and path issues
    const [tf, nsfw] = await Promise.all([
      import('@tensorflow/tfjs').catch(e => {
        console.error('Failed to load TensorFlow:', e);
        return null;
      }),
      import('nsfwjs').catch(e => {
        console.error('Failed to load NSFWJS:', e);
        return null;
      })
    ]);
    
    if (!tf || !nsfw) {
      console.error('Required modules could not be loaded');
      modelAvailable = false;
      return { success: false };
    }
    
    return { 
      success: true,
      tf,
      nsfw
    };
  } catch (error) {
    console.error('Error loading NSFW detection modules:', error);
    modelAvailable = false;
    return { success: false };
  }
}

/**
 * Initialize the NSFW detection model
 * This should be called on app init to preload the model
 */
export const initNsfwModel = async (): Promise<boolean> => {
  // Don't try to load if the model is already loading
  if (modelLoading) return false;
  
  // Don't try to load if we've determined it's not available
  if (!modelAvailable) return false;
  
  // If model is already loaded, we're good
  if (model) return true;
  
  // Set flag to prevent concurrent loading
  modelLoading = true;
  
  try {
    // Try to load the dependencies
    const deps = await loadDependencies();
    if (!deps.success) {
      modelLoading = false;
      modelAvailable = false;
      return false;
    }
    
    // Load the model
    try {
      // Use a public hosted model to avoid path issues
      model = await (deps.nsfw as any).load();
      console.log('NSFW detection model loaded successfully');
      modelLoading = false;
      return true;
    } catch (modelError) {
      console.error('Failed to load NSFW model:', modelError);
      modelLoading = false;
      modelAvailable = false;
      return false;
    }
  } catch (error) {
    console.error('Error initializing NSFW detection:', error);
    modelLoading = false;
    modelAvailable = false;
    return false;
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
  // If model isn't available, don't attempt the check
  if (!modelAvailable) {
    return {
      isNSFW: false,
      error: 'NSFW detection unavailable'
    };
  }
  
  try {
    // Try to initialize model if not already loaded
    if (!model) {
      const modelLoaded = await initNsfwModel();
      if (!modelLoaded) {
        return {
          isNSFW: false,
          error: 'NSFW detection model could not be loaded'
        };
      }
    }
    
    // Create an image element if a string was passed
    let imgElement: HTMLImageElement;
    if (typeof imageData === 'string') {
      imgElement = new Image();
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
  // If model isn't available, don't attempt the check
  if (!modelAvailable) {
    return {
      isNSFW: false,
      error: 'NSFW detection unavailable'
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
    console.error('Error processing file for NSFW check:', err);
    return {
      isNSFW: false,
      error: 'Failed to process image file for content safety check'
    };
  }
}; 