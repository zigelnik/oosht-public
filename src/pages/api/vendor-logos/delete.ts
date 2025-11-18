/**
 * Vendor Logo Delete API Endpoint
 * 
 * Deletes a vendor logo from Firestore
 * POST /api/vendor-logos/delete
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type ResponseData = {
  success?: boolean;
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
    const { eventId, logoId } = req.body;

    // Validate input
    if (!eventId || !logoId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = getAdminDb();
    const eventRef = db.collection('events').doc(eventId);

    // Check if event exists
    const eventDoc = await eventRef.get();
    if (!eventDoc.exists) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventData = eventDoc.data();
    const existingLogos = eventData?.vendorLogos || [];

    // Remove logo from array
    const updatedLogos = existingLogos.filter((logo: any) => logo.id !== logoId);

    // Update event document
    await eventRef.update({
      vendorLogos: updatedLogos,
    });

    return res.status(200).json({
      success: true,
    });

  } catch (error: any) {
    console.error('Error deleting vendor logo:', error);
    return res.status(500).json({
      error: error.message || 'Failed to delete vendor logo',
    });
  }
}

