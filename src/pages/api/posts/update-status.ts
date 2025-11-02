import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';

type ResponseData = {
  success?: boolean;
  error?: string;
};

/**
 * Update post status (approve/reject)
 * POST /api/posts/update-status
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { postId, status, userId } = req.body;

  if (!postId || !status || !userId) {
    return res.status(400).json({ error: 'postId, status, and userId are required' });
  }

  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const db = getAdminDb();
    
    // Get the post to verify it exists and get eventId
    const postRef = db.collection('posts').doc(postId);
    const postDoc = await postRef.get();
    
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const postData = postDoc.data();
    const eventId = postData?.eventId;

    if (!eventId) {
      return res.status(400).json({ error: 'Post has no eventId' });
    }

    // Get the event to check if user is the creator
    const eventRef = db.collection('events').doc(eventId);
    const eventDoc = await eventRef.get();
    
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data();
    const eventCreatorId = eventData?.userId;

    // Check if user is the event creator (original owner)
    if (eventCreatorId === userId) {
      // User is the original event creator, allow approval
    } else {
      // Check if user has event membership with OWNER or ADMIN role
      const membershipId = `${eventId}_${userId}`;
      const membershipRef = db.collection('eventMemberships').doc(membershipId);
      const membershipDoc = await membershipRef.get();

      if (!membershipDoc.exists) {
        return res.status(403).json({ error: 'User is not a member of this event' });
      }

      const membershipData = membershipDoc.data();
      const userRole = membershipData?.role;

      if (!['OWNER', 'ADMIN'].includes(userRole)) {
        return res.status(403).json({ error: 'Insufficient permissions. Only owners and admins can approve posts.' });
      }
    }

    // Update the post status
    await postRef.update({
      status,
      moderatedAt: Timestamp.now(),
      moderatedBy: userId
    });

    return res.status(200).json({ success: true });
  } catch (error: any) {
    // console.error('Error updating post status:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to update post status' 
    });
  }
}


