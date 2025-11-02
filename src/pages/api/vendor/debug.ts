import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

/**
 * DEBUG ENDPOINT
 * GET /api/vendor/debug?userId=XYZ
 * 
 * Shows all data related to a vendor to help debug issues
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { userId } = req.query;

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ error: 'userId is required' });
  }

  try {
    const db = getAdminDb();
    
    // 1. Check user document
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : null;
    
    // 2. Get ALL eventMemberships for this user (any role)
    const allMembershipsSnapshot = await db
      .collection('eventMemberships')
      .where('userId', '==', userId)
      .get();
    
    const allMemberships = allMembershipsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // 3. Get VENDOR_UPLOADER memberships specifically
    const vendorMembershipsSnapshot = await db
      .collection('eventMemberships')
      .where('userId', '==', userId)
      .where('role', '==', 'VENDOR_UPLOADER')
      .get();
    
    const vendorMemberships = vendorMembershipsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // 4. Get all invites for this user's email
    let invites: any[] = [];
    if (userData?.email) {
      const invitesSnapshot = await db
        .collection('vendorInvites')
        .where('email', '==', userData.email.toLowerCase())
        .get();
      
      invites = invitesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }
    
    return res.status(200).json({
      userId,
      user: userData,
      allMemberships: {
        count: allMemberships.length,
        data: allMemberships
      },
      vendorMemberships: {
        count: vendorMemberships.length,
        data: vendorMemberships
      },
      invites: {
        count: invites.length,
        data: invites
      }
    });
    
  } catch (error: any) {
    // console.error('Error in debug endpoint:', error);
    return res.status(500).json({ 
      error: error.message || 'Debug failed' 
    });
  }
}

