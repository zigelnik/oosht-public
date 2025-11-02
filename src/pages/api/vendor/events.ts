import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';

type VendorEvent = {
  id: string;
  name: string;
  date: any;
  location: string;
};

type ResponseData = {
  events?: VendorEvent[];
  error?: string;
};

/**
 * GET /api/vendor/events?userId=XYZ
 * Fetches all events where the user has VENDOR_UPLOADER role
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { userId } = req.query;

  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ error: 'userId is required' });
  }

  try {
    const db = getAdminDb();
    
    // Query eventMemberships for this user with VENDOR_UPLOADER role
    const membershipsSnapshot = await db
      .collection('eventMemberships')
      .where('userId', '==', userId)
      .where('role', '==', 'VENDOR_UPLOADER')
      .get();

    if (membershipsSnapshot.empty) {
      return res.status(200).json({ events: [] });
    }

    // Get all event IDs
    const eventIds = membershipsSnapshot.docs.map((doc) => doc.data().eventId);

    // Fetch event details
    const eventsPromises = eventIds.map((eventId) =>
      db.collection('events').doc(eventId).get()
    );

    const eventDocs = await Promise.all(eventsPromises);

    const events: VendorEvent[] = eventDocs
      .filter((doc) => doc.exists)
      .map((doc) => ({
        id: doc.id,
        name: doc.data()?.name || '',
        date: doc.data()?.date || null,
        location: doc.data()?.location || '',
      }));

    return res.status(200).json({ events });
  } catch (error: any) {
    // console.error('Error fetching vendor events:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to fetch events' 
    });
  }
}

