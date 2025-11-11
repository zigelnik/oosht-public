import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

// Note: Edge runtime is not compatible with AWS SDK (requires Node.js APIs)
// Keeping Node.js runtime for compatibility with S3Client
// export const config = { runtime: 'edge' }; // Cannot use - AWS SDK requires Node.js

type Data =
  | { error: string }
  | {
      uploadUrl: string;
      objectKey: string;
      publicUrl: string;
      requiredHeaders?: Record<string, string>;
    };

// Cloudflare R2 configuration via environment variables
const accessKeyId = process.env.CF_R2_ACCESS_KEY as string | undefined;
const secretAccessKey = process.env.CF_R2_SECRET_KEY as string | undefined;
const endpoint = process.env.R2_ENDPOINT as string;
const bucket = process.env.R2_BUCKET as string;
const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL as string | undefined;

const s3Client = (() => {
  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) {
    return null;
  }
  return new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true });
})();

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server. Check CF_R2_ACCESS_KEY, CF_R2_SECRET_KEY, endpoint, and bucket.' });
  }

  try {
    const { eventId, uploadType, eventDate } = req.body as { 
      contentType?: string; 
      eventId?: string; 
      uploadType?: string;
      eventDate?: string;
    };
    
    // Construct path based on upload type
    let folderPath = eventId || 'general';
    if (uploadType === 'vendor' && eventId) {
      folderPath = `${eventId}/vendor`;
    } else if (uploadType === 'presentation-video' && eventId) {
      // Use format: oosht/{eventId}/{date}/video/
      // Date format: YYYY-MM-DD (from event date or current date)
      const dateStr = eventDate 
        ? new Date(eventDate).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      // Check if publicBaseUrl already includes 'oosht' to avoid duplication
      const baseIncludesOosht = publicBaseUrl?.includes('/oosht');
      folderPath = baseIncludesOosht 
        ? `${eventId}/${dateStr}/video`
        : `${eventId}/${dateStr}/video`;
    }
    
    const key = `${folderPath}/${uuidv4()}.mp4`;

    const putCommand = new PutObjectCommand({ Bucket: bucket, Key: key });

    const uploadUrl = await getSignedUrl(s3Client, putCommand, { expiresIn: 60 * 15 }); // 15 minutes

    const base = publicBaseUrl || `${endpoint}/${bucket}`;
    const publicUrl = `${base}/${key}`;

    return res.status(200).json({
      uploadUrl,
      objectKey: key,
      publicUrl
    });
  } catch (error: any) {
    // console.error('R2 presign error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to create upload URL' });
  }
}


