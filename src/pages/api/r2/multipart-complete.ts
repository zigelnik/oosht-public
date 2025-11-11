import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, CompleteMultipartUploadCommand } from '@aws-sdk/client-s3';

type Data =
  | { error: string }
  | {
      publicUrl: string;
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
    const { uploadId, objectKey, parts } = req.body as {
      uploadId?: string;
      objectKey?: string;
      parts?: Array<{ partNumber: number; etag: string }>;
    };

    if (!uploadId || !objectKey || !parts || parts.length === 0) {
      return res.status(400).json({ error: 'Missing required fields: uploadId, objectKey, and parts' });
    }

    // Sort parts by part number
    const sortedParts = [...parts].sort((a, b) => a.partNumber - b.partNumber);

    // Complete multipart upload
    const completeCommand = new CompleteMultipartUploadCommand({
      Bucket: bucket,
      Key: objectKey,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: sortedParts.map((part) => ({
          PartNumber: part.partNumber,
          ETag: part.etag,
        })),
      },
    });

    await s3Client.send(completeCommand);

    const base = publicBaseUrl || `${endpoint}/${bucket}`;
    const publicUrl = `${base}/${objectKey}`;

    return res.status(200).json({
      publicUrl,
    });
  } catch (error: any) {
    console.error('Multipart complete error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to complete multipart upload' });
  }
}

