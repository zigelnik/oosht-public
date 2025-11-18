/**
 * Event Type Definitions
 * 
 * This file contains all the type definitions, interfaces, and constants
 * related to event data and UI. Centralizing these definitions makes it
 * easier to maintain type consistency across the event components.
 */

export interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
  liveFeedUrl?: string;
  designSettings?: DesignSettings;
  moderationEnabled?: boolean;
  imageModerationEnabled?: boolean;
  maxTextPostsPerGuest?: number;
  maxPhotoPostsPerGuest?: number;
  imageTransitionSpeed?: number; // in milliseconds
  profanityFilterEnabled?: boolean;
  galleryUploadDisabled?: boolean; // When true, guests can only use camera (default: true)
  imageCommentsDisabled?: boolean; // When true, guests cannot comment on images (default: false)
  presentationVideoUrl?: string; // R2 URL of uploaded video
  presentationVideoEnabled?: boolean; // Toggle to enable/disable video feature
  presentationVideoState?: 'idle' | 'ready' | 'playing' | 'paused'; // Current playback state
  isManuallyUnlocked?: boolean; // When true, event is manually unlocked by admin (bypasses automatic lock)
}

export interface DesignSettings {
  theme: string;
  primaryColor: string;
  secondaryColor: string;
  font: string;
  logoUrl: string;
  logoSize?: number;
  bgImgUrl?: string;
  topText?: string;
  bottomText?: string;
}

export interface EventFormData {
  name: string;
  date: string;
  type: string;
  location: string;
  moderationEnabled?: boolean;
  imageModerationEnabled?: boolean;
  maxTextPostsPerGuest?: number;
  maxPhotoPostsPerGuest?: number;
  imageTransitionSpeed?: number; // in milliseconds
  profanityFilterEnabled?: boolean;
  galleryUploadDisabled?: boolean; // When true, guests can only use camera (default: true)
  imageCommentsDisabled?: boolean; // When true, guests cannot comment on images (default: false)
  presentationVideoUrl?: string;
  presentationVideoEnabled?: boolean;
  isManuallyUnlocked?: boolean; // When true, event is manually unlocked by admin (bypasses automatic lock)
  designSettings: DesignSettings;
}

export type TabType = 'general' | 'appearance' | 'moderation' | 'collaborators' | 'gallery' | 'messages';

export const eventTypes = [
  'חתונה',
  'בר מצווה',
  'בת מצווה',
  'יום הולדת',
  'כנס',
  'אירוע חברה',
  'מסיבה',
  'אחר'
];

export const themeOptions = [
  'Default',
  'Modern',
  'Classic',
  'Elegant',
  'Playful',
  'Minimal'
];

export const fontOptions = [
  { value: 'Rubik, sans-serif', label: 'רוביק' },
  { value: 'Heebo, sans-serif', label: 'היבו' },
  { value: 'Varela Round, sans-serif', label: 'ורלה עגול' },
  { value: 'Alef, sans-serif', label: 'אלף' },
  { value: 'Amatic SC, cursive', label: 'אמטיק' },
  { value: 'Secular One, sans-serif', label: 'סקיולר' },
  { value: 'Suez One, serif', label: 'סואץ' },
  { value: 'Frank Ruhl Libre, serif', label: 'פרנק רוהל' },
  { value: 'Miriam Libre, sans-serif', label: 'מרים' },
  { value: 'Tinos, serif', label: 'טינוס' }
]; 