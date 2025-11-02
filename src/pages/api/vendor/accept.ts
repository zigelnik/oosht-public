/**
 * Vendor Invite Accept API Endpoint
 * 
 * Validates and accepts vendor invites
 * POST /api/vendor/accept
 * 
 * Two modes:
 * 1. Validation mode (validate: true) - Just check if token is valid
 * 2. Accept mode (accept: true) - Accept the invite and create membership
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';

type ResponseData = {
  success?: boolean;
  eventId?: string;
  invite?: any;
  error?: string;
};

/**
 * Get invite by token
 */
async function getInviteByToken(token: string): Promise<{ id: string; data: any } | null> {
  const db = getAdminDb();
  const invitesRef = db.collection('vendorInvites');
  const querySnapshot = await invitesRef.where('token', '==', token).get();
  
  if (querySnapshot.empty) {
    return null;
  }
  
  const inviteDoc = querySnapshot.docs[0];
  return {
    id: inviteDoc.id,
    data: inviteDoc.data()
  };
}

/**
 * Validate invite (check if it exists and is not expired/accepted)
 */
function validateInvite(inviteData: any): { valid: boolean; error?: string } {
  // Check if invite was already accepted
  if (inviteData.acceptedAt) {
    return { valid: false, error: 'This invite has already been accepted' };
  }
  
  // Check if invite has expired
  const now = new Date();
  // Admin SDK returns Timestamp objects directly
  const expiresAt = inviteData.expiresAt?._seconds 
    ? new Date(inviteData.expiresAt._seconds * 1000) 
    : new Date(inviteData.expiresAt);
  
  if (now > expiresAt) {
    return { valid: false, error: 'This invite has expired' };
  }
  
  return { valid: true };
}

/**
 * Create event membership for the vendor
 */
async function createVendorMembership(
  eventId: string, 
  userId: string, 
  createdBy: string
): Promise<void> {
  const db = getAdminDb();
  const membershipId = `${eventId}_${userId}`;
  const membershipRef = db.collection('eventMemberships').doc(membershipId);
  
  // Check if membership already exists
  const membershipSnap = await membershipRef.get();
  if (membershipSnap.exists) {
    // Membership already exists, just update it to VENDOR_UPLOADER role if needed
    const existingData = membershipSnap.data();
    if (existingData && existingData.role !== 'VENDOR_UPLOADER') {
      await membershipRef.update({
        role: 'VENDOR_UPLOADER',
        addedBy: createdBy
      });
    }
    return;
  }
  
  // Create new membership
  await membershipRef.set({
    eventId,
    userId,
    role: 'VENDOR_UPLOADER',
    createdAt: Timestamp.now(),
    addedBy: createdBy
  });
}

/**
 * Mark invite as accepted
 */
async function markInviteAccepted(inviteId: string): Promise<void> {
  const db = getAdminDb();
  const inviteRef = db.collection('vendorInvites').doc(inviteId);
  await inviteRef.update({
    acceptedAt: Timestamp.now()
  });
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { token, validate, accept, userId } = req.body;

    // Validate input
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Invalid token' });
    }

    // Get invite by token
    const invite = await getInviteByToken(token);
    
    if (!invite) {
      return res.status(404).json({ error: 'Invite not found' });
    }

    // Validate the invite
    const validation = validateInvite(invite.data);
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    // VALIDATION MODE: Just return invite data
    if (validate) {
      return res.status(200).json({
        success: true,
        invite: {
          eventId: invite.data.eventId,
          email: invite.data.email,
          createdAt: invite.data.createdAt,
          expiresAt: invite.data.expiresAt
        }
      });
    }

    // ACCEPT MODE: Create membership and mark invite as accepted
    if (accept) {
      if (!userId) {
        return res.status(400).json({ error: 'User ID is required to accept invite' });
      }

      // Create vendor membership
      await createVendorMembership(
        invite.data.eventId,
        userId,
        invite.data.createdBy
      );

      // Mark invite as accepted
      await markInviteAccepted(invite.id);

      return res.status(200).json({
        success: true,
        eventId: invite.data.eventId
      });
    }

    // Invalid mode
    return res.status(400).json({ error: 'Invalid request mode' });

  } catch (error: any) {
    // console.error('Error in vendor accept API:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to process invite' 
    });
  }
}

