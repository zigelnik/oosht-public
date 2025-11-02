import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3';

type Data =
  | { error: string }
  | { success: boolean };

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
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', 'DELETE');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server. Check CF_R2_ACCESS_KEY, CF_R2_SECRET_KEY, endpoint, and bucket.' });
  }

  try {
    const { imageUrl } = req.body as { imageUrl: string };
    
    if (!imageUrl) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    // Extract the object key from the public URL
    // Assuming the URL format is: https://domain.com/bucket/key
    const urlParts = imageUrl.split('/');
    const objectKey = urlParts.slice(3).join('/'); // Remove domain and bucket from URL

    if (!objectKey) {
      return res.status(400).json({ error: 'Invalid image URL format' });
    }

    const deleteCommand = new DeleteObjectCommand({ 
      Bucket: bucket, 
      Key: objectKey 
    });

    await s3Client.send(deleteCommand);

    return res.status(200).json({ success: true });
  } catch (error: any) {
    // console.error('R2 delete error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to delete image' });
  }
}
