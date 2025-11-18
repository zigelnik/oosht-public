/**
 * Vendor Logo Upload API Endpoint
 * 
 * Handles vendor logo uploads to R2 storage and updates Firestore
 * POST /api/vendor-logos/upload
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';
import { v4 as uuidv4 } from 'uuid';

type ResponseData = {
  success?: boolean;
  logoId?: string;
  logoUrl?: string;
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
    const { eventId, vendorId, vendorEmail, logoUrl } = req.body;

    // Validate input
    if (!eventId || !vendorId || !vendorEmail || !logoUrl) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(vendorEmail)) {
      return res.status(400).json({ error: 'Invalid email format' });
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
    
    // Generate logo ID
    const logoId = uuidv4();

    // Create logo entry
    const newLogo = {
      id: logoId,
      logoUrl,
      vendorId,
      vendorEmail: vendorEmail.toLowerCase().trim(),
      uploadedAt: Timestamp.now(),
    };

    // Add to vendorLogos array
    const updatedLogos = [...existingLogos, newLogo];

    // Update event document
    await eventRef.update({
      vendorLogos: updatedLogos,
    });

    return res.status(200).json({
      success: true,
      logoId,
      logoUrl,
    });

  } catch (error: any) {
    console.error('Error uploading vendor logo:', error);
    return res.status(500).json({
      error: error.message || 'Failed to upload vendor logo',
    });
  }
}

