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
}

export interface DesignSettings {
  theme: string;
  primaryColor: string;
  secondaryColor: string;
  font: string;
  logoUrl: string;
  backgroundImageUrl?: string;
  topText?: string;
  bottomText?: string;
}

export interface EventFormData {
  name: string;
  date: string;
  type: string;
  location: string;
  moderationEnabled?: boolean;
  designSettings: DesignSettings;
}

export type TabType = 'general' | 'appearance' | 'moderation' | 'collaborators' | 'gallery';

export const eventTypes = [
  'חתונה',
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
  'Arial, sans-serif',
  'Verdana, sans-serif',
  'Helvetica, sans-serif',
  'Georgia, serif',
  'Times New Roman, serif',
  'Courier New, monospace'
]; 