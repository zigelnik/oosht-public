/**
 * Timestamp utility functions
 * Handles normalization of Firestore Timestamp values from various formats
 */

import { Timestamp } from 'firebase/firestore';

/**
 * Normalize a timestamp value to a Firestore Timestamp
 * Handles various formats including server timestamps, client timestamps, and plain objects
 */
export const normalizeTimestamp = (value: any): Timestamp => {
  if (!value) return Timestamp.fromMillis(Date.now());
  if (typeof value.toMillis === 'function') return value as Timestamp;
  if (typeof value.seconds === 'number') {
    return Timestamp.fromMillis(
      value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1_000_000)
    );
  }
  if (typeof value._seconds === 'number') {
    return Timestamp.fromMillis(
      value._seconds * 1000 + Math.floor((value._nanoseconds || 0) / 1_000_000)
    );
  }
  return Timestamp.fromMillis(Date.now());
};

