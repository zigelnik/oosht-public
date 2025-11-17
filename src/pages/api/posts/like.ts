import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

interface LikeResponse {
  success?: boolean;
  likesCount?: number;
  liked?: boolean;
  likedBy?: string[];
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<LikeResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { postId, guestId } = req.body;

  if (!postId || !guestId) {
    return res.status(400).json({ error: 'Missing postId or guestId' });
  }

  try {
    const db = getAdminDb();
    const postRef = db.collection('posts').doc(postId);

    const result = await db.runTransaction(async (transaction) => {
      const postDoc = await transaction.get(postRef);

      if (!postDoc.exists) {
        throw new Error('Post not found');
      }

      const data = postDoc.data() || {};
      const likedBy: string[] = Array.isArray(data.likedBy) ? data.likedBy : [];
      const likesCount = typeof data.likesCount === 'number' ? data.likesCount : 0;

      const hasLiked = likedBy.includes(guestId);
      const updatedLikedBy = hasLiked
        ? likedBy.filter((id) => id !== guestId)
        : [...likedBy, guestId];
      const updatedLikesCount = hasLiked
        ? Math.max(0, likesCount - 1)
        : likesCount + 1;

      transaction.update(postRef, {
        likedBy: updatedLikedBy,
        likesCount: updatedLikesCount,
        updatedAt: FieldValue.serverTimestamp(),
      });

      return {
        likesCount: updatedLikesCount,
        liked: !hasLiked,
        likedBy: updatedLikedBy,
      };
    });

    return res.status(200).json({
      success: true,
      likesCount: result.likesCount,
      liked: result.liked,
      likedBy: result.likedBy,
    });
  } catch (error: any) {
    console.error('Error toggling like:', error);
    return res
      .status(500)
      .json({ error: error.message || 'Failed to toggle like' });
  }
}

