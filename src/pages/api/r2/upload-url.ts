import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

type Data =
  | { error: string }
  | {
      uploadUrl: string;
      objectKey: string;
      publicUrl: string;
      requiredHeaders: Record<string, string>;
    };

// Cloudflare R2 configuration via environment variables
const accessKeyId = process.env.R2_ACCESS_KEY_ID as string | undefined;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY as string | undefined;
const accountId = process.env.R2_ACCOUNT_ID as string | undefined; // optional if R2_ENDPOINT provided
const endpoint = (process.env.R2_ENDPOINT || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')) as string;
const bucket = process.env.R2_BUCKET_NAME as string | undefined;
const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL as string | undefined; // e.g., https://cdn.example.com or https://pub-xxxx.r2.dev

const s3Client = (() => {
  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) {
    return null;
  }
  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey }
  });
})();

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server' });
  }

  try {
    const { contentType, eventId } = req.body as { contentType?: string; eventId?: string };

    const safeContentType = typeof contentType === 'string' && contentType.length > 0 ? contentType : 'application/octet-stream';
    const key = `${eventId || 'general'}/${new Date().toISOString().slice(0, 10)}/${uuidv4()}`;

    const putCommand = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: safeContentType
    });

    const uploadUrl = await getSignedUrl(s3Client, putCommand, { expiresIn: 60 * 5 }); // 5 minutes

    const base = publicBaseUrl || `${endpoint}/${bucket}`;
    const publicUrl = `${base}/${key}`;

    return res.status(200).json({
      uploadUrl,
      objectKey: key,
      publicUrl,
      requiredHeaders: { 'Content-Type': safeContentType }
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Failed to create upload URL' });
  }
}


