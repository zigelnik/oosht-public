import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, AbortMultipartUploadCommand } from '@aws-sdk/client-s3';

type Data =
  | { error: string }
  | {
      success: boolean;
    };

// Cloudflare R2 configuration via environment variables
const accessKeyId = process.env.CF_R2_ACCESS_KEY as string | undefined;
const secretAccessKey = process.env.CF_R2_SECRET_KEY as string | undefined;
const endpoint = process.env.R2_ENDPOINT as string;
const bucket = process.env.R2_BUCKET as string;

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
    const { uploadId, objectKey } = req.body as {
      uploadId?: string;
      objectKey?: string;
    };

    if (!uploadId || !objectKey) {
      return res.status(400).json({ error: 'Missing required fields: uploadId and objectKey' });
    }

    // Abort multipart upload
    const abortCommand = new AbortMultipartUploadCommand({
      Bucket: bucket,
      Key: objectKey,
      UploadId: uploadId,
    });

    await s3Client.send(abortCommand);

    return res.status(200).json({
      success: true,
    });
  } catch (error: any) {
    // Don't fail if abort fails (best effort cleanup)
    console.warn('Multipart abort error:', error);
    return res.status(200).json({
      success: true, // Return success even if abort fails
    });
  }
}

