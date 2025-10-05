/**
 * This file contains type definitions for the Live Feed feature.
 * It defines interfaces for event data, posts, and component props
 * to ensure type safety throughout the application.
 */

import { CSSProperties } from 'react';
import { Timestamp } from 'firebase/firestore';

export interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  liveFeedUrl?: string;
  moderationEnabled?: boolean;
  designSettings?: {
    theme: string;
    primaryColor: string;
    secondaryColor: string;
    font: string;
    logoUrl: string;
  };
}

export interface Post {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: Timestamp;
  type: string; // 'text' or 'image'
  // Cloudflare Images fields (for image posts)
  cfImageId?: string;
  filename?: string;
  uploadedAt?: string; // ISO string provided by Cloudflare Images
  metadata?: Record<string, any>;
  status: 'pending' | 'approved' | 'rejected';
}

// Props for the ImageCarousel component
export interface ImageCarouselProps {
  imagePosts: Post[];
  formatPostTime: (timestamp: Timestamp) => string;
  eventStyles: Record<string, CSSProperties>;
  themeStyles: Partial<Record<string, CSSProperties>>;
}

// Props for the MessagesList component
export interface MessagesListProps {
  textPosts: Post[];
  guestId: string;
  eventStyles: Record<string, CSSProperties>;
  formatPostTime: (timestamp: Timestamp) => string;
}

// Props for the PostCreationModal component
export interface PostCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  guestName: string;
  newMessage: string;
  setNewMessage: (message: string) => void;
  selectedImage: File | null;
  handleImageSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  clearSelectedImage: () => void;
  imagePreview: string | null;
  isSending: boolean;
  moderationError: string | null;
  imageError: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  eventStyles?: Record<string, CSSProperties>;
  combinedStyles: Record<string, CSSProperties>;
  MAX_IMAGE_SIZE: number;
}

// Props for the NameSetupForm component
export interface NameSetupFormProps {
  tempName: string;
  setTempName: (name: string) => void;
  handleTempNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleNameKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  commitName: () => void;
  combinedStyles: Record<string, CSSProperties>;
}

// Props for the EventHeader component
export interface EventHeaderProps {
  event: EventData | null;
  combinedStyles: Record<string, CSSProperties>;
} 