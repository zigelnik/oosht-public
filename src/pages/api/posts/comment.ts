import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { v4 as uuidv4 } from 'uuid';

interface CommentResponse {
  success?: boolean;
  comment?: any;
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CommentResponse>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { postId, guestId, guestName, text, parentCommentId } = req.body;

  if (!postId || !guestId || !guestName || !text?.trim()) {
    return res
      .status(400)
      .json({ error: 'Missing postId, guestId, guestName or text' });
  }

  if (text.trim().length > 300) {
    return res.status(400).json({ error: 'Comment is too long' });
  }

  try {
    const db = getAdminDb();
    const postRef = db.collection('posts').doc(postId);

    const comment: any = {
      id: uuidv4(),
      guestId,
      guestName: guestName.trim(),
      text: text.trim(),
      createdAt: Timestamp.now(),
    };

    // Include parentCommentId if it's a reply
    if (parentCommentId) {
      comment.parentCommentId = parentCommentId;
    }

    await postRef.update({
      comments: FieldValue.arrayUnion(comment),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return res.status(200).json({ success: true, comment });
  } catch (error: any) {
    console.error('Error adding comment:', error);
    return res
      .status(500)
      .json({ error: error.message || 'Failed to add comment' });
  }
}

