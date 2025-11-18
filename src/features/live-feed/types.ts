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
  userId?: string; // Event creator/owner ID
  moderationEnabled?: boolean;
  imageModerationEnabled?: boolean;
  vendorModerationEnabled?: boolean; // Controls if vendor uploads need approval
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
  designSettings?: {
    theme: string;
    primaryColor: string;
    secondaryColor: string;
    font: string;
    logoUrl: string;
    bgImgUrl?: string;
    logoSize?: number;
    topText?: string;
    bottomText?: string;
  };
  useLegacyFeed?: boolean;
  vendorLogos?: VendorLogo[];
  vendorCarouselEnabled?: boolean;
}

export interface VendorLogo {
  id: string;
  logoUrl: string;
  vendorId: string;
  vendorEmail: string;
  uploadedAt: Timestamp;
}

export interface PostComment {
  id: string;
  guestId: string;
  guestName: string;
  text: string;
  createdAt: Timestamp;
  parentCommentId?: string; // Optional field to support reply relationships
}

export interface Post {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: Timestamp;
  type: string; // 'text' or 'image'
  imageUrl?: string; // R2 public URL
  status: 'pending' | 'approved' | 'rejected' | 'hidden';
  uploaderId?: string | null; // vendor userId or null for guest
  uploaderType?: 'VENDOR_UPLOADER' | 'GUEST'; // vendor or guest
  likesCount?: number;
  likedBy?: string[];
  comments?: PostComment[];
}

// Props for the ImageCarousel component
export interface ImageCarouselProps {
  imagePosts: Post[];
  formatPostTime: (timestamp: Timestamp) => string;
  eventStyles: Record<string, CSSProperties>;
  themeStyles: Partial<Record<string, CSSProperties>>;
  isChatHidden?: boolean;
  imageTransitionSpeed?: number; // in milliseconds
  showCaptionOverlay?: boolean;
  showLikeCount?: boolean;
  isFullWidth?: boolean;
}

// Props for the MessagesList component
export interface MessagesListProps {
  textPosts: Post[];
  guestId: string;
  eventStyles: Record<string, CSSProperties>;
  formatPostTime: (timestamp: Timestamp) => string;
  isChatHidden?: boolean;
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
  remainingPosts?: number;
  remainingPhotoPosts?: number;
  isAuthenticated?: boolean;
  uploadProgress?: number;
  uploadStatus?: string | null;
  showCaptionInput?: boolean;
  onCancelUpload?: () => void;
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

