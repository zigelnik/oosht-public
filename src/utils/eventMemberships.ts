/**
 * Event Memberships Utilities
 * 
 * Helper functions for managing event memberships and vendor invites.
 */

import { db } from '@/lib/firebaseConfig';
import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  serverTimestamp,
  Timestamp,
  deleteDoc
} from 'firebase/firestore';
import { EventMembership, EventMembershipRole, VendorInvite, VendorInviteRole } from '@/types/database';

/**
 * Create or update an event membership
 */
export async function createEventMembership(
  eventId: string,
  userId: string,
  role: EventMembershipRole,
  addedBy?: string
): Promise<void> {
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = doc(db, 'eventMemberships', membershipId);
  
  await setDoc(membershipRef, {
    eventId,
    userId,
    role,
    createdAt: serverTimestamp(),
    ...(addedBy && { addedBy })
  });
}

/**
 * Get event membership for a user
 */
export async function getEventMembership(
  eventId: string,
  userId: string
): Promise<EventMembership | null> {
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = doc(db, 'eventMemberships', membershipId);
  const membershipSnap = await getDoc(membershipRef);
  
  if (!membershipSnap.exists()) {
    return null;
  }
  
  return membershipSnap.data() as EventMembership;
}

/**
 * Get all memberships for an event
 */
export async function getEventMemberships(eventId: string): Promise<EventMembership[]> {
  const membershipsRef = collection(db, 'eventMemberships');
  const q = query(membershipsRef, where('eventId', '==', eventId));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => doc.data() as EventMembership);
}

/**
 * Get all events for a user (by membership)
 */
export async function getUserEventMemberships(userId: string): Promise<EventMembership[]> {
  const membershipsRef = collection(db, 'eventMemberships');
  const q = query(membershipsRef, where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => doc.data() as EventMembership);
}

/**
 * Check if a user has a specific role in an event
 */
export async function hasEventRole(
  eventId: string,
  userId: string,
  role: EventMembershipRole
): Promise<boolean> {
  const membership = await getEventMembership(eventId, userId);
  return membership?.role === role;
}

/**
 * Check if a user is a vendor for an event
 */
export async function isEventVendor(eventId: string, userId: string): Promise<boolean> {
  return hasEventRole(eventId, userId, 'VENDOR_UPLOADER');
}

/**
 * Delete an event membership
 */
export async function deleteEventMembership(
  eventId: string,
  userId: string
): Promise<void> {
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = doc(db, 'eventMemberships', membershipId);
  await deleteDoc(membershipRef);
}

/**
 * Generate a random token for vendor invites
 */
function generateInviteToken(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

/**
 * Create a vendor invite
 */
export async function createVendorInvite(
  eventId: string,
  email: string,
  createdBy: string,
  expirationDays: number = 7
): Promise<string> {
  const token = generateInviteToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expirationDays);
  
  const inviteRef = doc(collection(db, 'vendorInvites'));
  await setDoc(inviteRef, {
    eventId,
    email,
    role: 'VENDOR_UPLOADER',
    token,
    expiresAt: Timestamp.fromDate(expiresAt),
    createdAt: serverTimestamp(),
    createdBy
  });
  
  return inviteRef.id;
}

/**
 * Get vendor invite by token
 */
export async function getVendorInviteByToken(token: string): Promise<VendorInvite | null> {
  const invitesRef = collection(db, 'vendorInvites');
  const q = query(invitesRef, where('token', '==', token));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    return null;
  }
  
  return querySnapshot.docs[0].data() as VendorInvite;
}

/**
 * Accept a vendor invite
 */
export async function acceptVendorInvite(
  inviteId: string,
  userId: string
): Promise<void> {
  const inviteRef = doc(db, 'vendorInvites', inviteId);
  const inviteSnap = await getDoc(inviteRef);
  
  if (!inviteSnap.exists()) {
    throw new Error('Invite not found');
  }
  
  const invite = inviteSnap.data() as VendorInvite;
  
  // Check if invite has expired
  const now = new Date();
  const expiresAt = invite.expiresAt.toDate();
  if (now > expiresAt) {
    throw new Error('Invite has expired');
  }
  
  // Check if invite has already been accepted
  if (invite.acceptedAt) {
    throw new Error('Invite has already been accepted');
  }
  
  // Create event membership for the vendor
  await createEventMembership(invite.eventId, userId, 'VENDOR_UPLOADER', invite.createdBy);
  
  // Mark invite as accepted
  await setDoc(inviteRef, {
    ...invite,
    acceptedAt: serverTimestamp()
  }, { merge: true });
}

/**
 * Get all vendor invites for an event
 */
export async function getEventVendorInvites(eventId: string): Promise<VendorInvite[]> {
  const invitesRef = collection(db, 'vendorInvites');
  const q = query(invitesRef, where('eventId', '==', eventId));
  const querySnapshot = await getDocs(q);
  
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      ...data,
      id: doc.id,
      eventId: data.eventId,
      email: data.email,
      role: data.role as VendorInviteRole,
      token: data.token,
      expiresAt: data.expiresAt,
      createdAt: data.createdAt,
      createdBy: data.createdBy,
      ...(data.acceptedAt && { acceptedAt: data.acceptedAt })
    } as VendorInvite;
  });
}

/**
 * Delete a vendor invite
 */
export async function deleteVendorInvite(inviteId: string): Promise<void> {
  const inviteRef = doc(db, 'vendorInvites', inviteId);
  await deleteDoc(inviteRef);
}

