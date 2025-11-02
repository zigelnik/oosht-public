import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  success?: boolean;
  error?: string;
};

/**
 * Delete a post (vendor only can delete their own posts)
 * POST /api/posts/delete
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { postId, userId } = req.body;

  if (!postId || !userId) {
    return res.status(400).json({ error: 'postId and userId are required' });
  }

  try {
    const db = getAdminDb();
    
    // Get the post to verify ownership
    const postRef = db.collection('posts').doc(postId);
    const postDoc = await postRef.get();
    
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const postData = postDoc.data();
    
    // Check if the user is the uploader (vendor who created the post)
    if (postData?.uploaderId !== userId) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    // Check if the post is from a vendor
    if (postData?.uploaderType !== 'VENDOR_UPLOADER') {
      return res.status(403).json({ error: 'Only vendor posts can be deleted by vendors' });
    }

    // Delete the post
    await postRef.delete();

    return res.status(200).json({ success: true });
  } catch (error: any) {
    // console.error('Error deleting post:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to delete post' 
    });
  }
}

