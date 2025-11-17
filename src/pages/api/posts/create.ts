import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp, FieldValue } from 'firebase-admin/firestore';

type ResponseData = {
  success?: boolean;
  post?: any;
  error?: string;
};

/**
 * Create a new post with server-side quota validation and batch writes
 * POST /api/posts/create
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    eventId,
    guestId,
    content,
    imageUrl,
    type,
    guestName,
    isAuthenticated,
    userId,
    uploaderType,
    uploaderId
  } = req.body;

  // Validate required fields
  if (!eventId || !guestId || !guestName || !type) {
    return res.status(400).json({ error: 'Missing required fields: eventId, guestId, guestName, type' });
  }

  // Validate type
  if (!['text', 'image'].includes(type)) {
    return res.status(400).json({ error: 'Invalid post type. Must be "text" or "image"' });
  }

  // Validate content based on type
  if (type === 'text' && !content?.trim()) {
    return res.status(400).json({ error: 'Text posts must have content' });
  }

  if (type === 'image' && !imageUrl) {
    return res.status(400).json({ error: 'Image posts must have imageUrl' });
  }

  // Validate caption length (max 50 characters for image posts)
  if (type === 'image' && content && content.trim().length > 50) {
    return res.status(400).json({ error: 'Caption must be 50 characters or less' });
  }

  try {
    const db = getAdminDb();
    
    // Get event document to check moderation settings and limits
    const eventRef = db.collection('events').doc(eventId);
    const eventDoc = await eventRef.get();
    
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data();
    if (!eventData) {
      return res.status(404).json({ error: 'Event data not found' });
    }

    // Get event limits
    const maxTextPostsPerGuest = eventData.maxTextPostsPerGuest ?? 5;
    const maxPhotoPostsPerGuest = eventData.maxPhotoPostsPerGuest ?? 5;

    // Get or create guest document
    const guestDocId = `${eventId}_${guestId}`;
    const guestRef = db.collection('eventGuests').doc(guestDocId);
    const guestDoc = await guestRef.get();

    let textPostCount = 0;
    let photoPostCount = 0;

    if (guestDoc.exists) {
      const guestData = guestDoc.data();
      textPostCount = guestData?.textPostCount ?? 0;
      photoPostCount = guestData?.photoPostCount ?? 0;
    }

    // Validate quota server-side
    if (type === 'text' && textPostCount >= maxTextPostsPerGuest) {
      return res.status(429).json({ 
        error: 'You have reached the maximum number of text posts allowed.' 
      });
    }

    if (type === 'image' && photoPostCount >= maxPhotoPostsPerGuest) {
      return res.status(429).json({ 
        error: 'You have reached the maximum number of photo posts allowed.' 
      });
    }

    // Determine post status based on moderation settings
    const isModerated = type === 'image' 
      ? (eventData.imageModerationEnabled === true)
      : (eventData.moderationEnabled === true);
    
    const postStatus = isModerated ? 'pending' : 'approved';

    // Create batch for atomic writes
    const batch = db.batch();

    // Create post document
    const postsRef = db.collection('posts');
    const newPostRef = postsRef.doc();
    
    const postData: any = {
      content: content?.trim() || '',
      guestName: guestName.trim(),
      guestId: guestId,
      eventId: eventId,
      createdAt: Timestamp.now(),
      type: type,
      status: postStatus,
      isAuthenticated: isAuthenticated || false,
      uploaderType: uploaderType || 'GUEST',
      likesCount: 0,
      likedBy: [],
      comments: [],
    };

    if (imageUrl) {
      postData.imageUrl = imageUrl;
    }

    if (userId) {
      postData.userId = userId;
    }

    if (uploaderId) {
      postData.uploaderId = uploaderId;
    }

    batch.set(newPostRef, postData);

    // Update or create guest document with incremented counter
    const guestUpdateData: any = {
      eventId: eventId,
      guestId: guestId,
    };

    if (type === 'text') {
      guestUpdateData.textPostCount = FieldValue.increment(1);
      guestUpdateData.photoPostCount = photoPostCount; // Keep existing value
    } else {
      guestUpdateData.textPostCount = textPostCount; // Keep existing value
      guestUpdateData.photoPostCount = FieldValue.increment(1);
    }

    // Set lastUpdated timestamp
    guestUpdateData.lastUpdated = Timestamp.now();

    if (guestDoc.exists) {
      batch.update(guestRef, guestUpdateData);
    } else {
      // Initialize counters if creating new document
      if (type === 'text') {
        guestUpdateData.textPostCount = 1;
        guestUpdateData.photoPostCount = 0;
      } else {
        guestUpdateData.textPostCount = 0;
        guestUpdateData.photoPostCount = 1;
      }
      batch.set(guestRef, guestUpdateData);
    }

    // Commit batch
    await batch.commit();

    // Return created post with ID
    const createdPost = {
      id: newPostRef.id,
      ...postData,
      createdAt: postData.createdAt.toMillis(), // Convert to milliseconds for client
    };

    return res.status(200).json({ 
      success: true,
      post: createdPost
    });
  } catch (error: any) {
    console.error('Error creating post:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to create post' 
    });
  }
}
