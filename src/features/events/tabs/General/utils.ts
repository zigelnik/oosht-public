/**
 * General Tab Utility Functions
 */

import React from 'react';

const typeLabelMap: Record<string, string> = {
  Wedding: 'חתונה',
  Birthday: 'יום הולדת',
  Conference: 'כנס',
  Corporate: 'אירוע חברה',
  Party: 'מסיבה',
  Other: 'אחר'
};

/**
 * Get type label in Hebrew
 */
export const getTypeLabel = (value: string): string => {
  return typeLabelMap[value] || value;
};

/**
 * Ensure date is in YYYY-MM-DD format for input
 */
export const formatDateForInput = (dateStr: string): string => {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return dateStr;
};

/**
 * Show DD/MM/YYYY to the user
 */
export const formatDateForDisplay = (dateStr: string): string => {
  if (!dateStr) return '';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, y, m, d] = match;
    return `${d}/${m}/${y}`;
  }
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    const y = String(date.getFullYear());
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${d}/${m}/${y}`;
  }
  return dateStr;
};

/**
 * Open date picker
 */
export const openDatePicker = (dateInputRef: React.RefObject<HTMLInputElement | null>) => {
  const el = dateInputRef.current;
  if (!el) return;
  el.focus();
  // @ts-ignore - showPicker is supported on many modern browsers
  if (typeof el.showPicker === 'function') {
    // @ts-ignore
    el.showPicker();
  } else {
    el.click();
  }
};

/**
 * Open type dropdown
 */
export const openTypeDropdown = (typeSelectRef: React.RefObject<HTMLSelectElement | null>) => {
  const el = typeSelectRef.current;
  if (el) {
    el.focus();
    setTimeout(() => {
      if (el.showPicker && typeof el.showPicker === 'function') {
        // @ts-ignore - showPicker is supported on modern browsers
        el.showPicker();
      } else {
        const clickEvent = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        el.dispatchEvent(clickEvent);
      }
    }, 0);
  }
};

