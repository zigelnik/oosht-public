/**
 * Cancel Vendor Invite API Endpoint
 * 
 * Cancels a pending vendor invitation
 * POST /api/vendor/cancel-invite
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  success?: boolean;
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { inviteId } = req.body;

    // Validate input
    if (!inviteId) {
      return res.status(400).json({ error: 'Missing inviteId' });
    }

    // Use Admin SDK to delete the invite
    const db = getAdminDb();
    const inviteRef = db.collection('vendorInvites').doc(inviteId);
    
    // Check if invite exists
    const inviteDoc = await inviteRef.get();
    if (!inviteDoc.exists) {
      return res.status(404).json({ error: 'Invite not found' });
    }

    const inviteData = inviteDoc.data();
    
    // Don't allow canceling already accepted invites
    if (inviteData?.acceptedAt) {
      return res.status(400).json({ error: 'Cannot cancel an accepted invite' });
    }

    // Delete the invite
    await inviteRef.delete();

    // console.log(`✅ Invite cancelled: ${inviteId} for ${inviteData?.email}`);

    return res.status(200).json({ 
      success: true
    });

  } catch (error: any) {
    // console.error('Error cancelling invite:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to cancel invite' 
    });
  }
}

