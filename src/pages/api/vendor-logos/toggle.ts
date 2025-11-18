/**
 * Vendor Carousel Toggle API Endpoint
 * 
 * Toggles the vendor carousel enabled/disabled state
 * POST /api/vendor-logos/toggle
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  success?: boolean;
  enabled?: boolean;
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { eventId, enabled } = req.body;

    // Validate input
    if (!eventId || typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = getAdminDb();
    const eventRef = db.collection('events').doc(eventId);

    // Check if event exists
    const eventDoc = await eventRef.get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Update event document
    await eventRef.update({
      vendorCarouselEnabled: enabled,
    });

    return res.status(200).json({
      success: true,
      enabled,
    });

  } catch (error: any) {
    console.error('Error toggling vendor carousel:', error);
    return res.status(500).json({
      error: error.message || 'Failed to toggle vendor carousel',
    });
  }
}

