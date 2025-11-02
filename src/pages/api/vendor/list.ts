/**
 * List Vendors and Invites API
 * 
 * Server-side endpoint to fetch vendor invites and memberships
 * GET /api/vendor/list?eventId=xyz
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  success?: boolean;
  invites?: any[];
  vendors?: any[];
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { eventId } = req.query;

    // Validate input
    if (!eventId || typeof eventId !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid eventId' });
    }

    // Use Admin SDK to bypass security rules
    const db = getAdminDb();
    
    // Fetch vendor invites for this event
    const invitesSnapshot = await db.collection('vendorInvites')
      .where('eventId', '==', eventId)
      .orderBy('createdAt', 'desc')
      .get();
    
    const invites = invitesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    // Fetch vendor memberships for this event
    const membershipsSnapshot = await db.collection('eventMemberships')
      .where('eventId', '==', eventId)
      .where('role', '==', 'VENDOR_UPLOADER')
      .get();
    
    // Enrich vendors with user email information
    const vendors = await Promise.all(
      membershipsSnapshot.docs.map(async (doc) => {
        const membershipData = doc.data();
        const userId = membershipData.userId;
        
        // Fetch user email from users collection
        let userEmail = 'Unknown';
        try {
          const userDoc = await db.collection('users').doc(userId).get();
          if (userDoc.exists) {
            const userData = userDoc.data();
            userEmail = userData?.email || 'Unknown';
          }
        } catch (error) {
          // console.error(`Error fetching user ${userId}:`, error);
        }
        
        return {
          ...membershipData,
          id: doc.id,
          userEmail,
          disabled: membershipData.disabled || false
        };
      })
    );

    return res.status(200).json({
      success: true,
      invites,
      vendors
    });

  } catch (error: any) {
    // console.error('Error fetching vendor data:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to fetch vendor data' 
    });
  }
}

