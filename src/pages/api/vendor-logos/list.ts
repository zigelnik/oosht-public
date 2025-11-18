/**
 * Vendor Logos List API Endpoint
 * 
 * Fetches all vendor logos for an event
 * GET /api/vendor-logos/list?eventId=XXX
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  logos?: any[];
  carouselEnabled?: boolean;
  error?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { eventId } = req.query;

    // Validate input
    if (!eventId || typeof eventId !== 'string') {
      return res.status(400).json({ error: 'Missing eventId parameter' });
    }

    const db = getAdminDb();
    const eventRef = db.collection('events').doc(eventId);

    // Check if event exists
    const eventDoc = await eventRef.get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data();
    const logos = eventData?.vendorLogos || [];
    const carouselEnabled = eventData?.vendorCarouselEnabled || false;

    // Convert Firestore timestamps to serializable format
    const serializedLogos = logos.map((logo: any) => ({
      ...logo,
      uploadedAt: logo.uploadedAt?.toDate?.()?.toISOString() || logo.uploadedAt,
    }));

    return res.status(200).json({
      logos: serializedLogos,
      carouselEnabled,
    });

  } catch (error: any) {
    console.error('Error fetching vendor logos:', error);
    return res.status(500).json({
      error: error.message || 'Failed to fetch vendor logos',
    });
  }
}

