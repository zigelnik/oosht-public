/**
 * Database Type Definitions
 * 
 * This file contains type definitions for Firestore collections
 * to ensure type safety throughout the application.
 */

import { Timestamp } from 'firebase/firestore';

/**
 * User Role Type
 */
export type UserRole = 'eventManager' | 'admin';

/**
 * Event Membership Role Type
 */
export type EventMembershipRole = 'OWNER' | 'ADMIN' | 'VENDOR_UPLOADER' | 'GUEST';

/**
 * Vendor Invite Role Type
 */
export type VendorInviteRole = 'VENDOR_UPLOADER';

/**
 * Uploader Type for Posts
 */
export type UploaderType = 'VENDOR_UPLOADER' | 'GUEST';

/**
 * User Document Interface
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  events?: string[];
}

/**
 * Event Membership Document Interface
 * Collection: eventMemberships/{eventId_userId}
 */
export interface EventMembership {
  eventId: string;
  userId: string;
  role: EventMembershipRole;
  createdAt: Timestamp;
  addedBy?: string;
}

/**
 * Vendor Invite Document Interface
 * Collection: vendorInvites/{inviteId}
 */
export interface VendorInvite {
  eventId: string;
  email: string;
  role: VendorInviteRole;
  token: string;
  expiresAt: Timestamp;
  acceptedAt?: Timestamp;
  createdAt: Timestamp;
  createdBy: string;
}

/**
 * Post Document Interface (Updated)
 */
export interface PostData {
  id: string;
  content: string;
  guestName: string;
  guestId: string;
  eventId: string;
  createdAt: Timestamp;
  type: 'text' | 'image';
  imageUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  uploaderId?: string | null;
  uploaderType?: UploaderType;
  isAuthenticated?: boolean;
  userId?: string | null;
}

