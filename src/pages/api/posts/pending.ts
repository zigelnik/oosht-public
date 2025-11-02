import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type PendingPost = {
  id: string;
  eventId: string;
  type: string;
  imageUrl?: string;
  content: string;
  guestName: string;
  uploaderId?: string;
  uploaderType?: string;
  status: string;
  createdAt: any;
};

type ResponseData = {
  posts?: PendingPost[];
  error?: string;
};

/**
 * GET /api/posts/pending?eventId=XYZ
 * Fetches all pending posts for an event
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { eventId, userId } = req.query;

  if (!eventId || typeof eventId !== 'string') {
    return res.status(400).json({ error: 'eventId is required' });
  }

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ error: 'userId is required' });
  }

  try {
    const db = getAdminDb();
    
    // Verify user has permission to view pending posts
    // Get the event to check if user is the creator
    const eventRef = db.collection('events').doc(eventId);
    const eventDoc = await eventRef.get();
    
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data();
    const eventCreatorId = eventData?.userId;

    // Check if user is the event creator (original owner)
    let hasPermission = false;
    
    if (eventCreatorId === userId) {
      hasPermission = true;
    } else {
      // Check if user has event membership with OWNER or ADMIN role
      const membershipId = `${eventId}_${userId}`;
      const membershipRef = db.collection('eventMemberships').doc(membershipId);
      const membershipDoc = await membershipRef.get();

      if (membershipDoc.exists) {
        const membershipData = membershipDoc.data();
        const userRole = membershipData?.role;
        hasPermission = ['OWNER', 'ADMIN'].includes(userRole);
      }
    }

    if (!hasPermission) {
      return res.status(403).json({ error: 'Insufficient permissions. Only owners and admins can view pending posts.' });
    }
    
    // Query pending posts for this event
    const postsSnapshot = await db
      .collection('posts')
      .where('eventId', '==', eventId)
      .where('status', '==', 'pending')
      .orderBy('createdAt', 'desc')
      .get();

    const posts: PendingPost[] = postsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as PendingPost));

    return res.status(200).json({ posts });
  } catch (error: any) {
    // console.error('Error fetching pending posts:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to fetch pending posts' 
    });
  }
}


