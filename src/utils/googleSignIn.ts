import { GoogleAuthProvider, signInWithPopup, Auth, UserCredential } from 'firebase/auth';

/**
 * Custom Google sign-in with centered popup
 * Firebase Auth manages the popup internally, but we can intercept window.open
 * to ensure proper centering. This function wraps signInWithPopup with custom
 * popup positioning logic.
 */
export const signInWithGoogleCentered = async (auth: Auth): Promise<UserCredential> => {
  const provider = new GoogleAuthProvider();
  
  // Configure provider settings
  provider.setCustomParameters({
    prompt: 'select_account'
  });
  
  // Store original window.open
  const originalOpen = window.open;
  let popupWindow: Window | null = null;
  let overrideActive = true;
  
  // Override window.open to center the popup - use arrow function to preserve 'this'
  const overrideOpen = function(url?: string | URL, target?: string, features?: string): Window | null {
    // Check if this is likely a popup (no specific target or _blank, or contains Google/Firebase URLs)
    const urlString = url?.toString() || '';
    const isAuthPopup = 
      overrideActive && (
        !target || 
        target === '_blank' || 
        urlString.includes('google.com') ||
        urlString.includes('accounts.google.com') ||
        urlString.includes('firebaseapp.com') ||
        urlString.includes('oauth') ||
        urlString.includes('identitytoolkit')
      );
    
    if (isAuthPopup && url) {
      // Calculate centered position using viewport and window position
      const width = 500;
      const height = 600;
      
      // Get window dimensions and position - use multiple fallbacks
      const windowWidth = window.outerWidth || window.innerWidth || document.documentElement.clientWidth || 800;
      const windowHeight = window.outerHeight || window.innerHeight || document.documentElement.clientHeight || 600;
      const windowLeft = window.screenLeft !== undefined ? window.screenLeft : (window.screenX !== undefined ? window.screenX : 0);
      const windowTop = window.screenTop !== undefined ? window.screenTop : (window.screenY !== undefined ? window.screenY : 0);
      
      // Calculate center of the current browser window
      const left = Math.max(0, Math.floor(windowLeft + (windowWidth - width) / 2));
      const top = Math.max(0, Math.floor(windowTop + (windowHeight - height) / 2));
      
      // Create centered features string - ensure all positioning params are included
      const centeredFeatures = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,toolbar=no,location=no,status=no,menubar=no`;
      
      // Call original open with centered features
      popupWindow = originalOpen.call(window, url, target || '_blank', centeredFeatures);
      
      // If popup was created, try to center it (works for same-origin)
      if (popupWindow) {
        // Use setTimeout to ensure popup is fully loaded
        setTimeout(() => {
          try {
            popupWindow?.moveTo(left, top);
            popupWindow?.focus();
          } catch (e) {
            // Cross-origin restrictions might prevent moveTo, but features should handle it
            console.debug('Could not move popup (cross-origin restriction)');
          }
        }, 100);
      }
      
      return popupWindow;
    }
    
    // For other cases, use original behavior
    return originalOpen.call(window, url, target, features);
  };
  
  // Set override BEFORE calling signInWithPopup
  window.open = overrideOpen;
  
  try {
    const result = await signInWithPopup(auth, provider);
    return result;
  } catch (error: any) {
    // Restore original window.open immediately
    overrideActive = false;
    window.open = originalOpen;
    
    // Close popup if it's still open
    if (popupWindow) {
      const win = popupWindow as Window;
      try {
        if (!win.closed) {
          win.close();
        }
      } catch (e) {
        // Ignore errors when closing popup
      }
    }
    
    // Handle specific errors gracefully
    if (error.code === 'auth/popup-blocked') {
      throw new Error('Popup was blocked. Please allow popups for this site.');
    }
    if (error.code === 'auth/popup-closed-by-user') {
      // User closed the popup - this is not really an error, just return silently
      throw new Error('Sign-in was cancelled.');
    }
    if (error.code === 'auth/cancelled-popup-request') {
      // Another popup is already open or popup was cancelled
      throw new Error('Sign-in was cancelled. Please try again.');
    }
    throw error;
  } finally {
    // Restore original window.open after a delay to ensure Firebase is done
    overrideActive = false;
    setTimeout(() => {
      window.open = originalOpen;
    }, 2000);
  }
};

