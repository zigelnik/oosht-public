/**
 * Vendor Remove API Endpoint
 * 
 * Removes a vendor's membership from an event
 * POST /api/vendor/remove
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
    const { eventId, userId } = req.body;

    // Validate input
    if (!eventId || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Delete the vendor membership using Admin SDK
    const db = getAdminDb();
    const membershipId = `${eventId}_${userId}`;
    const membershipRef = db.collection('eventMemberships').doc(membershipId);
    
    // Check if membership exists
    const membershipDoc = await membershipRef.get();
    if (!membershipDoc.exists) {
      return res.status(404).json({ error: 'Vendor membership not found' });
    }

    // Verify it's a vendor role
    const membershipData = membershipDoc.data();
    if (membershipData?.role !== 'VENDOR_UPLOADER') {
      return res.status(400).json({ error: 'Not a vendor membership' });
    }

    // Delete the membership
    await membershipRef.delete();

    // console.log(`✅ Vendor removed: ${userId} from event ${eventId}`);

    return res.status(200).json({ 
      success: true
    });

  } catch (error: any) {
    // console.error('Error removing vendor:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to remove vendor' 
    });
  }
}

