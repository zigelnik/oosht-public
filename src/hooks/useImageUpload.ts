/**
 * Hook for handling image uploads with NSFW checks, validation, and cancellation support
 * Reuses existing utilities: uploadQueue, multipartUpload, retry, nsfwWorker, nsfwCheck
 */

import { useState, useEffect, useRef, startTransition } from 'react';
import { retryWithBackoff } from '@/utils/retry';
import {
  performMultipartUpload,
  initiateMultipartUpload,
  uploadAllParts,
  completeMultipartUpload,
  abortMultipartUpload,
} from '@/utils/multipartUpload';
import { initializeUploadQueue } from '@/utils/uploadQueue';
import { nsfwWorker } from '@/utils/nsfwWorker';
import { initNsfwModel } from '@/utils/nsfwCheck';
import { moderateContent } from '@/utils/profanityFilter';
import { EventData } from '@/features/live-feed';
import { useAuth } from '@/hooks/useAuth';
import { isEventLocked } from '@/utils/eventLock';

interface UseImageUploadParams {
  eventId: string | string[] | undefined;
  event: EventData | null;
  guestId: string;
  guestName: string;
  isAuthenticated: boolean;
  isEventManager: boolean;
  remainingPhotoPosts: number;
  setRemainingPhotoPosts: React.Dispatch<React.SetStateAction<number>>;
  setModerationError: (error: string | null) => void;
}

export const useImageUpload = ({
  eventId,
  event,
  guestId,
  guestName,
  isAuthenticated,
  isEventManager,
  remainingPhotoPosts,
  setRemainingPhotoPosts,
  setModerationError,
}: UseImageUploadParams) => {
  const { user, profile } = useAuth();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [nsfwModelReady, setNsfwModelReady] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadQueueInitialized = useRef(false);
  const activeUploadXHR = useRef<XMLHttpRequest | null>(null);
  const activeMultipartAbortController = useRef<AbortController | null>(null);
  const activeMultipartUploadId = useRef<{ uploadId: string; objectKey: string } | null>(null);

  // Initialize upload queue
  useEffect(() => {
    if (!uploadQueueInitialized.current && eventId) {
      const uploadFunction = async (
        file: File,
        eventId: string,
        contentType: string,
        onProgress?: (progress: number) => void,
        abortSignal?: AbortSignal
      ): Promise<string> => {
        const MULTIPART_THRESHOLD = 5 * 1024 * 1024; // 5MB

        // Use multipart for files > 5MB
        if (file.size > MULTIPART_THRESHOLD) {
          return await performMultipartUpload(file, eventId, contentType, onProgress);
        } else {
          // Use single PUT for smaller files
          return await retryWithBackoff(
            async () => {
              const presignRes = await fetch('/api/r2/upload-url', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contentType, eventId }),
                signal: abortSignal,
              });

              if (!presignRes.ok) {
                const msg = await presignRes.text().catch(() => '');
                throw new Error(`Failed to get R2 upload URL: ${presignRes.status} ${msg}`);
              }

              const { uploadUrl, publicUrl } = await presignRes.json();

              return new Promise<string>((resolve, reject) => {
                const xhr = new XMLHttpRequest();

                if (abortSignal) {
                  abortSignal.addEventListener('abort', () => {
                    xhr.abort();
                    reject(new Error('Upload aborted'));
                  });
                }

                xhr.upload.addEventListener('progress', (e) => {
                  if (e.lengthComputable && onProgress) {
                    onProgress((e.loaded / e.total) * 100);
                  }
                });

                xhr.addEventListener('load', () => {
                  if (xhr.status >= 200 && xhr.status < 300) {
                    resolve(publicUrl);
                  } else {
                    reject(new Error(`Upload failed with status ${xhr.status}`));
                  }
                });

                xhr.addEventListener('error', () => {
                  reject(new Error('Network error during upload'));
                });

                xhr.open('PUT', uploadUrl);
                xhr.setRequestHeader('Content-Type', contentType);
                xhr.send(file);
              });
            },
            {
              maxRetries: 3,
              initialDelay: 1000,
              retryable: (error) => {
                if (error.message?.includes('Network') || error.message?.includes('Failed to fetch')) {
                  return true;
                }
                if (error.status >= 500) {
                  return true;
                }
                return false;
              },
            }
          );
        }
      };

      initializeUploadQueue(uploadFunction, 2); // Max 2 concurrent uploads
      uploadQueueInitialized.current = true;
    }
  }, [eventId]);

  // Initialize NSFW detection model during idle time
  useEffect(() => {
    nsfwWorker.preloadModel();

    const loadNsfwModel = async () => {
      try {
        const originalConsoleError = console.error;
        const suppressedErrors = [
          'Cannot read properties of undefined (reading',
          'producer',
          'Failed to compile fragment shader',
          'WebGL warning',
          'tensorflow',
          'model loading failed',
        ];

        console.error = function (...args) {
          const errorString = args.join(' ');
          if (suppressedErrors.some((errText) => errorString.includes(errText))) {
            console.warn('Suppressed TensorFlow error');
            return;
          }
          originalConsoleError.apply(console, args);
        };

        const modelInitialized = await initNsfwModel();
        console.error = originalConsoleError;

        if (modelInitialized) {
          setNsfwModelReady(true);
        }
      } catch (err) {
        // Silently fail - model will load on first use
      }
    };

    loadNsfwModel().catch(() => {
      // Silently fail - model will load on first use
    });

    return () => {
      nsfwWorker.terminate();
      setNsfwModelReady(false);
    };
  }, []);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null);

    // Check if event is locked (only for non-managers)
    const locked = isEventLocked(event);
    if (locked && !isEventManager) {
      setImageError('האירוע ננעל. לא ניתן להעלות תמונות יותר.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    // Check limit BEFORE allowing image selection
    if (!isEventManager && remainingPhotoPosts <= 0) {
      setImageError('הגעת למגבלת התמונות המותרות.');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/bmp'];
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

      const isValidMimeType = allowedTypes.includes(file.type.toLowerCase());
      const isValidExtension = allowedExtensions.includes(fileExtension);

      if (!isValidMimeType || file.type.toLowerCase() === 'image/gif' || file.type.startsWith('video/')) {
        setImageError('.רק קבצי תמונה סטטיים מותרים (JPG, PNG, WEBP, BMP). קבצי GIF וסרטונים אינם נתמכים.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const rejectedExtensions = ['.gif', '.mp4', '.mov', '.avi', '.webm', '.mkv', '.flv'];
      if (rejectedExtensions.includes(fileExtension)) {
        setImageError('Only static image files are allowed (JPG, PNG, WEBP, BMP). GIFs and videos are not supported.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      const maxBytes = 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        setImageError('Image too large. Max 10 MiB for uploads.');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }

      setIsSending(true);
      setSelectedImage(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          if (img.width > 12000 || img.height > 12000) {
            setImageError('Image dimensions exceed 12,000px in width or height.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
          }
          setImagePreview(dataUrl);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);

      // Always run NSFW check
      try {
        const nsfwCheckResult = await nsfwWorker.checkImage(file);

        if (nsfwCheckResult.isNSFW) {
          setImageError('נראה שהתמונה הזו מכילה תוכן לא הולם ולא ניתן להעלות אותה.');
          setSelectedImage(null);
          setImagePreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setIsSending(false);
          return;
        } else if (nsfwCheckResult.error) {
          if (nsfwCheckResult.error.includes('not ready')) {
            setImageError('מערכת בדיקת התוכן לא מוכנה. אנא נסה שוב בעוד כמה רגעים.');
            setSelectedImage(null);
            setImagePreview(null);
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
            setIsSending(false);
            return;
          }
          setImageError('לא ניתן לבדוק את התמונה. אנא נסה תמונה אחרת.');
          setSelectedImage(null);
          setImagePreview(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          setIsSending(false);
          return;
        }
      } catch (err) {
        setImageError('שגיאה בבדיקת התמונה. אנא נסה שוב.');
        setSelectedImage(null);
        setImagePreview(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setIsSending(false);
        return;
      } finally {
        setIsSending(false);
      }
    }
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async (
    e: React.FormEvent,
    newMessage: string,
    setNewMessage: (message: string) => void
  ) => {
    e.preventDefault();

    // Check if event is locked (only for non-managers)
    const locked = isEventLocked(event);
    if (locked && !isEventManager) {
      setModerationError('האירוע ננעל. לא ניתן להעלות תמונות יותר.');
      return;
    }

    if (imageError) {
      return;
    }

    if (!selectedImage && fileInputRef.current?.files && fileInputRef.current.files.length > 0) {
      setImageError('נראה שהתמונה הזו מכילה תוכן לא הולם ולא ניתן להעלות אותה.');
      return;
    }

    setModerationError(null);

    const senderName = isAuthenticated && profile?.name ? profile.name : guestName;
    const senderId = guestId;

    if (!eventId || (!newMessage.trim() && !selectedImage) || !senderName.trim() || !senderId) {
      return;
    }

    if (!isEventManager && selectedImage && remainingPhotoPosts <= 0) {
      setModerationError('הגעת למגבלת התמונות המותרות.');
      return;
    }

    if (newMessage.trim().length > 50) {
      setModerationError('הברכה חייבת להיות עד 50 תווים.');
      return;
    }

    if (event?.profanityFilterEnabled !== false && newMessage.trim()) {
      const messageModeration = moderateContent(newMessage.trim());
      if (!messageModeration.isClean) {
        setModerationError('Your message contains inappropriate content. Please revise and try again.');
        return;
      }
    }

    if (event?.profanityFilterEnabled !== false) {
      const nameModeration = moderateContent(senderName.trim());
      if (!nameModeration.isClean) {
        setModerationError('Your name contains inappropriate content. Please change your name and try again.');
        return;
      }
    }

    setIsSending(true);
    setUploadProgress(0);
    setUploadStatus(null);

    try {
      let postType = 'text';
      let imageUrl: string | null = null;

      if (selectedImage) {
        try {
          postType = 'image';
          const MULTIPART_THRESHOLD = 5 * 1024 * 1024;
          const useMultipart = selectedImage.size > MULTIPART_THRESHOLD;

          if (useMultipart) {
            setUploadStatus('מתחיל העלאה...');
            const abortController = new AbortController();
            activeMultipartAbortController.current = abortController;

            imageUrl = await retryWithBackoff(
              async () => {
                if (abortController.signal.aborted) {
                  throw new Error('Upload aborted');
                }

                setUploadProgress(5);
                const initResponse = await initiateMultipartUpload(
                  selectedImage,
                  eventId as string,
                  selectedImage.type
                );

                activeMultipartUploadId.current = {
                  uploadId: initResponse.uploadId,
                  objectKey: initResponse.objectKey,
                };

                if (abortController.signal.aborted) {
                  await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                  activeMultipartUploadId.current = null;
                  throw new Error('Upload aborted');
                }

                try {
                  setUploadProgress(10);
                  const parts = await uploadAllParts(
                    selectedImage,
                    initResponse.parts,
                    (progress) => {
                      if (abortController.signal.aborted) {
                        return;
                      }
                      const overallProgress = 10 + progress * 0.8;
                      setUploadProgress(overallProgress);
                      if (overallProgress < 10) {
                        setUploadStatus('מתחיל העלאה...');
                      } else if (overallProgress < 90) {
                        setUploadStatus(`מעלה... ${Math.round(overallProgress)}%`);
                      } else {
                        setUploadStatus('מסיים העלאה...');
                      }
                    }
                  );

                  if (abortController.signal.aborted) {
                    await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                    activeMultipartUploadId.current = null;
                    throw new Error('Upload aborted');
                  }

                  setUploadProgress(90);
                  const completeResponse = await completeMultipartUpload(
                    initResponse.uploadId,
                    initResponse.objectKey,
                    parts
                  );

                  setUploadProgress(100);
                  activeMultipartUploadId.current = null;
                  return completeResponse.publicUrl;
                } catch (error: any) {
                  if (!abortController.signal.aborted && activeMultipartUploadId.current) {
                    await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
                  }
                  activeMultipartUploadId.current = null;
                  throw error;
                }
              },
              {
                maxRetries: 3,
                initialDelay: 1000,
                retryable: (error, attempt = 0) => {
                  if (abortController.signal.aborted) {
                    return false;
                  }
                  const isRetryable =
                    error.message?.includes('Network') ||
                    error.message?.includes('timeout') ||
                    error.message?.includes('Failed to');
                  if (isRetryable) {
                    setUploadStatus(`מנסה שוב... (ניסיון ${attempt + 1}/3)`);
                  }
                  return isRetryable;
                },
              }
            );

            activeMultipartAbortController.current = null;
            activeMultipartUploadId.current = null;
          } else {
            setUploadStatus('מתחיל העלאה...');
            imageUrl = await retryWithBackoff(
              async () => {
                const presignRes = await retryWithBackoff(
                  async () => {
                    const res = await fetch('/api/r2/upload-url', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ contentType: selectedImage.type, eventId }),
                    });

                    if (!res.ok) {
                      const msg = await res.text().catch(() => '');
                      throw new Error(`Failed to get upload URL: ${res.status} ${msg}`);
                    }

                    return res.json();
                  },
                  {
                    maxRetries: 3,
                    initialDelay: 1000,
                  }
                );

                const { uploadUrl, publicUrl } = presignRes;

                return new Promise<string>((resolve, reject) => {
                  const xhr = new XMLHttpRequest();
                  activeUploadXHR.current = xhr;

                  xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) {
                      const progress = (e.loaded / e.total) * 100;
                      setUploadProgress(progress);
                      if (progress < 90) {
                        setUploadStatus(`מעלה... ${Math.round(progress)}%`);
                      } else {
                        setUploadStatus('מסיים העלאה...');
                      }
                    }
                  });

                  xhr.addEventListener('load', () => {
                    activeUploadXHR.current = null;
                    if (xhr.status >= 200 && xhr.status < 300) {
                      setUploadProgress(100);
                      setUploadStatus('העלאה הושלמה');
                      resolve(publicUrl);
                    } else {
                      reject(new Error(`Upload failed with status ${xhr.status}`));
                    }
                  });

                  xhr.addEventListener('error', () => {
                    activeUploadXHR.current = null;
                    reject(new Error('Network error during upload'));
                  });

                  xhr.addEventListener('abort', () => {
                    activeUploadXHR.current = null;
                    reject(new Error('Upload aborted'));
                  });

                  xhr.open('PUT', uploadUrl);
                  xhr.setRequestHeader('Content-Type', selectedImage.type);
                  xhr.send(selectedImage);
                });
              },
              {
                maxRetries: 3,
                initialDelay: 1000,
                retryable: (error, attempt = 0) => {
                  const isRetryable =
                    error.message?.includes('Network') ||
                    error.message?.includes('timeout') ||
                    error.message?.includes('Failed to') ||
                    error.message?.includes('status 5');
                  if (isRetryable) {
                    setUploadStatus(`מנסה שוב... (ניסיון ${attempt + 1}/3)`);
                    setUploadProgress(0);
                  }
                  return isRetryable;
                },
              }
            );
          }

          setUploadProgress(100);
          setUploadStatus(null);
          activeUploadXHR.current = null;
          activeMultipartAbortController.current = null;
          activeMultipartUploadId.current = null;
        } catch (err: any) {
          if (!err.message?.includes('aborted')) {
            activeUploadXHR.current = null;
            activeMultipartAbortController.current = null;
            activeMultipartUploadId.current = null;
          }
          console.error('Error uploading image:', err);

          let errorMessage = 'נכשל בהעלאת התמונה. אנא נסה שוב.';
          if (err.message?.includes('Network') || err.message?.includes('timeout')) {
            errorMessage = 'שגיאת רשת. אנא בדוק את החיבור ונסה שוב.';
          } else if (err.message?.includes('status 4')) {
            errorMessage = 'שגיאה בהעלאה. אנא נסה שוב.';
          } else if (err.message?.includes('status 5')) {
            errorMessage = 'שגיאת שרת. אנא נסה שוב בעוד כמה רגעים.';
          }

          startTransition(() => {
            setImageError(errorMessage);
          });
          setUploadProgress(0);
          setUploadStatus(null);
          setIsSending(false);
          return;
        }
      }

      const uploaderType = isAuthenticated ? 'GUEST' : 'GUEST';
      const uploaderId = isAuthenticated ? user?.uid || null : null;

      const createPostResponse = await retryWithBackoff(
        async () => {
          const res = await fetch('/api/posts/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventId: eventId,
              guestId: senderId,
              content: newMessage.trim(),
              imageUrl: imageUrl,
              type: postType,
              guestName: senderName.trim(),
              isAuthenticated: isAuthenticated,
              userId: isAuthenticated ? user?.uid : null,
              uploaderType: uploaderType,
              uploaderId: uploaderId,
            }),
          });

          if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
            const error = new Error(errorData.error || 'Failed to create post');
            (error as any).status = res.status;
            throw error;
          }

          return res;
        },
        {
          maxRetries: 2,
          initialDelay: 1000,
          retryable: (error: any) => {
            return (
              error.status >= 500 ||
              error.message?.includes('Network') ||
              error.message?.includes('Failed to fetch')
            );
          },
        }
      );

      if (!createPostResponse.ok) {
        const errorData = await createPostResponse.json().catch(() => ({ error: 'Unknown error' }));

        startTransition(() => {
          if (createPostResponse.status === 429) {
            setModerationError(errorData.error || 'You have reached the maximum number of posts allowed.');
          } else if (createPostResponse.status === 400) {
            setModerationError(errorData.error || 'Invalid post data. Please check your input.');
          } else {
            setModerationError('Failed to send message. Please try again.');
            console.error('Error creating post:', errorData);
          }
        });
        setIsSending(false);
        return;
      }

      const result = await createPostResponse.json();
      const createdPost = result.post;

      if (postType === 'image' && !isEventManager) {
        setRemainingPhotoPosts((prev) => Math.max(0, prev - 1));
      }

      if (createdPost.status === 'pending') {
        const moderationMessage =
          postType === 'image'
            ? 'התמונה נשלחה וממתינה לאישור מהמנהל.'
            : 'ההודעה נשלחה וממתינה לאישור מהמנהל.';
        startTransition(() => {
          setModerationError(moderationMessage);
          setTimeout(() => {
            startTransition(() => setModerationError(null));
          }, 3000);
        });
      }

      startTransition(() => {
        setNewMessage('');
        clearSelectedImage();
        setUploadProgress(0);
        setUploadStatus(null);
        activeUploadXHR.current = null;
        activeMultipartAbortController.current = null;
        activeMultipartUploadId.current = null;
      });
    } catch (err: any) {
      console.error('Error sending message:', err);

      if (err.status === 429) {
        startTransition(() => {
          setModerationError('הגעת למגבלת ההודעות המותרות.');
        });
      } else if (err.status === 400) {
        startTransition(() => {
          setModerationError('נתונים לא תקינים. אנא בדוק את הקלט ונסה שוב.');
        });
      } else if (err.status >= 500) {
        startTransition(() => {
          setModerationError('שגיאת שרת. אנא נסה שוב בעוד כמה רגעים.');
        });
      } else {
        startTransition(() => {
          setModerationError('נכשל בשליחת ההודעה. אנא נסה שוב.');
        });
      }

      startTransition(() => {
        setUploadProgress(0);
        setUploadStatus(null);
        activeUploadXHR.current = null;
        activeMultipartAbortController.current = null;
        activeMultipartUploadId.current = null;
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelUpload = async () => {
    if (activeUploadXHR.current) {
      activeUploadXHR.current.abort();
      activeUploadXHR.current = null;
    }

    if (activeMultipartAbortController.current) {
      activeMultipartAbortController.current.abort();

      if (activeMultipartUploadId.current) {
        try {
          await abortMultipartUpload(
            activeMultipartUploadId.current.uploadId,
            activeMultipartUploadId.current.objectKey
          );
        } catch (error) {
          console.warn('Failed to abort multipart upload on server:', error);
        }
        activeMultipartUploadId.current = null;
      }

      activeMultipartAbortController.current = null;
    }

    setIsSending(false);
    setUploadProgress(0);
    setUploadStatus(null);
    setImageError(null);
    setModerationError(null);
  };

  return {
    selectedImage,
    imagePreview,
    imageError,
    isSending,
    uploadProgress,
    uploadStatus,
    handleImageSelect,
    clearSelectedImage,
    handleSendMessage,
    handleCancelUpload,
    nsfwModelReady,
    fileInputRef,
  };
};

