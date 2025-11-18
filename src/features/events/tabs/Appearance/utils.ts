/**
 * Appearance Tab Utility Functions
 */

import { EventFormData } from '../../types';

/**
 * Get theme preview image path based on selected theme
 */
export const getThemePreviewImage = (theme: string): string => {
  switch (theme) {
    case 'אנרגטית':
      return '/assets/themes/theme_energetic.svg';
    case 'קלאסית':
      return '/assets/themes/theme_classic.svg';
    case 'אלגנטית':
      return '/assets/themes/theme_elegant.svg';
    default:
      return '/assets/themes/theme_classic.svg';
  }
};

/**
 * Check if background image should cover entire screen
 */
export const isFullCoverTheme = (theme: string): boolean => {
  return theme === 'אנרגטית' || theme === 'קלאסית';
};

/**
 * Get the background image URL (either preview or saved)
 */
export const getBackgroundImageUrl = (
  backgroundPreview?: string,
  bgImgUrl?: string
): string => {
  return backgroundPreview || bgImgUrl || '';
};

