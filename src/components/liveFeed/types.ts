/**
 * This file contains type definitions for the Live Feed feature.
 * It defines interfaces for event data, posts, and component props
 * to ensure type safety throughout the application.
 */

export interface EventData {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  liveFeedUrl?: string;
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
  createdAt: any;
  type: string; // 'text' or 'image'
  imageData?: string; // Base64 encoded image
  status: string;
}

// Props for the ImageCarousel component
export interface ImageCarouselProps {
  imagePosts: Post[];
  formatPostTime: (timestamp: any) => string;
  eventStyles: any;
  themeStyles: any;
}

// Props for the MessagesList component
export interface MessagesListProps {
  textPosts: Post[];
  guestId: string;
  eventStyles: any;
  formatPostTime: (timestamp: any) => string;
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
  fileInputRef: React.RefObject<HTMLInputElement> | null;
  eventStyles: any;
  combinedStyles: any;
  MAX_IMAGE_SIZE: number;
}

// Props for the NameSetupForm component
export interface NameSetupFormProps {
  tempName: string;
  setTempName: (name: string) => void;
  handleTempNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleNameKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  commitName: () => void;
  combinedStyles: any;
}

// Props for the EventHeader component
export interface EventHeaderProps {
  event: EventData | null;
  combinedStyles: any;
} 