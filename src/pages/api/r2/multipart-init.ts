import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, CreateMultipartUploadCommand, UploadPartCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

type Data =
  | { error: string }
  | {
      uploadId: string;
      parts: Array<{
        partNumber: number;
        uploadUrl: string;
      }>;
      objectKey: string;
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

// Part size: 5MB (R2 minimum)
const PART_SIZE = 5 * 1024 * 1024;

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server. Check CF_R2_ACCESS_KEY, CF_R2_SECRET_KEY, endpoint, and bucket.' });
  }

  try {
    const { fileName, contentType, fileSize, eventId, uploadType } = req.body as {
      fileName?: string;
      contentType?: string;
      fileSize?: number;
      eventId?: string;
      uploadType?: string;
    };

    if (!fileSize || fileSize <= 0) {
      return res.status(400).json({ error: 'Invalid file size' });
    }

    // Determine file extension from content type
    let extension = 'jpg'; // default
    if (contentType) {
      if (contentType.includes('png')) {
        extension = 'png';
      } else if (contentType.includes('webp')) {
        extension = 'webp';
      } else if (contentType.includes('gif')) {
        extension = 'gif';
      } else if (contentType.includes('bmp')) {
        extension = 'bmp';
      } else if (contentType.includes('jpeg') || contentType.includes('jpg')) {
        extension = 'jpg';
      } else if (contentType.includes('mp4')) {
        extension = 'mp4';
      } else if (contentType.includes('mov')) {
        extension = 'mov';
      } else if (contentType.includes('webm')) {
        extension = 'webm';
      }
    }

    // Construct path based on upload type (vendor or general)
    let folderPath = eventId || 'general';
    if (uploadType === 'vendor' && eventId) {
      folderPath = `${eventId}/vendor`;
    }

    const objectKey = `${folderPath}/${new Date().toISOString().slice(0, 10)}/${uuidv4()}.${extension}`;

    // Create multipart upload
    const createMultipartCommand = new CreateMultipartUploadCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: contentType || 'application/octet-stream',
    });

    const { UploadId } = await s3Client.send(createMultipartCommand);

    if (!UploadId) {
      return res.status(500).json({ error: 'Failed to create multipart upload' });
    }

    // Calculate number of parts
    const partCount = Math.ceil(fileSize / PART_SIZE);

    // Generate presigned URLs for each part
    const parts: Array<{ partNumber: number; uploadUrl: string }> = [];
    for (let i = 1; i <= partCount; i++) {
      const uploadPartCommand = new UploadPartCommand({
        Bucket: bucket,
        Key: objectKey,
        PartNumber: i,
        UploadId: UploadId,
      });

      const uploadUrl = await getSignedUrl(s3Client, uploadPartCommand, { expiresIn: 60 * 60 }); // 1 hour

      parts.push({
        partNumber: i,
        uploadUrl,
      });
    }

    const base = publicBaseUrl || `${endpoint}/${bucket}`;
    const publicUrl = `${base}/${objectKey}`;

    return res.status(200).json({
      uploadId: UploadId,
      parts,
      objectKey,
      publicUrl,
    });
  } catch (error: any) {
    console.error('Multipart init error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to initiate multipart upload' });
  }
}

