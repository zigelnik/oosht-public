/**
 * Multipart upload utility for Cloudflare R2
 * Handles large file uploads by splitting them into parts
 */

export interface MultipartInitResponse {
  uploadId: string;
  parts: Array<{
    partNumber: number;
    uploadUrl: string;
  }>;
  objectKey: string;
  publicUrl: string;
}

export interface MultipartPart {
  partNumber: number;
  etag: string;
}

export interface MultipartCompleteResponse {
  publicUrl: string;
}

// Minimum part size for R2 is 5MB
const MIN_PART_SIZE = 5 * 1024 * 1024; // 5MB
const PART_SIZE = 5 * 1024 * 1024; // 5MB (use consistent size)
const MAX_CONCURRENT_PARTS = 3; // Upload up to 3 parts in parallel

/**
 * Calculate the number of parts needed for a file
 */
export function calculatePartCount(fileSize: number): number {
  return Math.ceil(fileSize / PART_SIZE);
}

/**
 * Initiate a multipart upload
 */
export async function initiateMultipartUpload(
  file: File,
  eventId: string,
  contentType: string
): Promise<MultipartInitResponse> {
  const response = await fetch('/api/r2/multipart-init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType,
      fileSize: file.size,
      eventId,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Failed to initiate multipart upload');
  }

  return response.json();
}

/**
 * Upload a single part with retry logic
 */
export async function uploadPart(
  uploadUrl: string,
  partNumber: number,
  partData: Blob,
  onProgress?: (loaded: number, total: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(e.loaded, e.total);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        // Extract ETag from response headers
        const etag = xhr.getResponseHeader('ETag') || xhr.getResponseHeader('etag') || '';
        // Remove quotes if present
        resolve(etag.replace(/^"|"$/g, ''));
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during part upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.send(partData);
  });
}

/**
 * Upload all parts with concurrency control
 */
export async function uploadAllParts(
  file: File,
  parts: Array<{ partNumber: number; uploadUrl: string }>,
  onProgress?: (progress: number) => void
): Promise<MultipartPart[]> {
  const partCount = parts.length;
  const uploadedParts: MultipartPart[] = [];
  const errors: Error[] = [];

  // Upload parts with concurrency limit
  const uploadPromises: Promise<void>[] = [];
  let completedParts = 0;

  for (let i = 0; i < partCount; i++) {
    const part = parts[i];
    const start = i * PART_SIZE;
    const end = Math.min(start + PART_SIZE, file.size);
    const partData = file.slice(start, end);

    const uploadPromise = uploadPart(
      part.uploadUrl,
      part.partNumber,
      partData,
      (loaded, total) => {
        // Calculate overall progress
        const partProgress = (loaded / total) * (100 / partCount);
        const overallProgress = (completedParts / partCount) * 100 + partProgress;
        if (onProgress) {
          onProgress(Math.min(overallProgress, 100));
        }
      }
    )
      .then((etag) => {
        uploadedParts.push({ partNumber: part.partNumber, etag });
        completedParts++;
      })
      .catch((error) => {
        errors.push(error);
      });

    uploadPromises.push(uploadPromise);

    // Limit concurrent uploads
    if (uploadPromises.length >= MAX_CONCURRENT_PARTS) {
      await Promise.race(uploadPromises);
      // Remove completed promises
      for (let j = uploadPromises.length - 1; j >= 0; j--) {
        const promise = uploadPromises[j];
        try {
          await Promise.race([promise, Promise.resolve()]);
          uploadPromises.splice(j, 1);
        } catch {
          // Keep failed promises for error handling
        }
      }
    }
  }

  // Wait for all remaining uploads
  await Promise.all(uploadPromises);

  if (errors.length > 0) {
    throw new Error(`Failed to upload ${errors.length} part(s): ${errors[0].message}`);
  }

  // Sort parts by part number (required by R2)
  uploadedParts.sort((a, b) => a.partNumber - b.partNumber);

  return uploadedParts;
}

/**
 * Complete a multipart upload
 */
export async function completeMultipartUpload(
  uploadId: string,
  objectKey: string,
  parts: MultipartPart[]
): Promise<MultipartCompleteResponse> {
  const response = await fetch('/api/r2/multipart-complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uploadId,
      objectKey,
      parts,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Failed to complete multipart upload');
  }

  return response.json();
}

/**
 * Abort a multipart upload (cleanup)
 */
export async function abortMultipartUpload(
  uploadId: string,
  objectKey: string
): Promise<void> {
  try {
    await fetch('/api/r2/multipart-abort', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadId, objectKey }),
    });
  } catch (error) {
    // Silently fail - cleanup is best effort
    console.warn('Failed to abort multipart upload:', error);
  }
}

/**
 * Perform a complete multipart upload flow
 */
export async function performMultipartUpload(
  file: File,
  eventId: string,
  contentType: string,
  onProgress?: (progress: number) => void
): Promise<string> {
  // Initiate multipart upload
  if (onProgress) onProgress(5);
  const initResponse = await initiateMultipartUpload(file, eventId, contentType);

  try {
    // Upload all parts
    if (onProgress) onProgress(10);
    const parts = await uploadAllParts(file, initResponse.parts, (progress) => {
      // Map 10-90% to part upload progress
      if (onProgress) {
        onProgress(10 + (progress * 0.8));
      }
    });

    // Complete multipart upload
    if (onProgress) onProgress(90);
    const completeResponse = await completeMultipartUpload(
      initResponse.uploadId,
      initResponse.objectKey,
      parts
    );

    if (onProgress) onProgress(100);
    return completeResponse.publicUrl;
  } catch (error) {
    // Abort on failure
    await abortMultipartUpload(initResponse.uploadId, initResponse.objectKey);
    throw error;
  }
}

