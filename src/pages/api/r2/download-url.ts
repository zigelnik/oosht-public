import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

type Data =
  | { error: string }
  | { downloadUrl: string };

// Cloudflare R2 configuration via environment variables
const accessKeyId = process.env.CF_R2_ACCESS_KEY as string | undefined;
const secretAccessKey = process.env.CF_R2_SECRET_KEY as string | undefined;
const endpoint = process.env.R2_ENDPOINT as string;
const bucket = process.env.R2_BUCKET as string;

const s3Client = (() => {
  if (!accessKeyId || !secretAccessKey || !endpoint || !bucket) {
    return null;
  }
  return new S3Client({ 
    region: 'auto', 
    endpoint, 
    credentials: { accessKeyId, secretAccessKey }, 
    forcePathStyle: true 
  });
})();

// Helper function to extract object key from R2 URL
const extractObjectKeyFromUrl = (imageUrl: string): string | null => {
  try {
    // Extract the path after r2.dev/
    const r2DevIndex = imageUrl.indexOf('r2.dev/');
    if (r2DevIndex !== -1) {
      let key = imageUrl.substring(r2DevIndex + 'r2.dev/'.length);
      
      // If the key starts with the bucket name followed by /, remove it
      if (bucket && key.startsWith(bucket + '/')) {
        key = key.substring(bucket.length + 1);
      }
      
      return key;
    }
    
    // Fallback: parse URL normally and remove bucket if present
    const url = new URL(imageUrl);
    const pathParts = url.pathname.split('/').filter(p => p);
    
    // Remove bucket name if it's the first part
    if (pathParts.length > 0 && pathParts[0] === bucket) {
      return pathParts.slice(1).join('/');
    }
    
    return pathParts.join('/');
  } catch (error) {
    // console.error('Error parsing URL:', error);
    return null;
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server.' });
  }

  try {
    const { imageUrl } = req.body as { imageUrl?: string };
    
    if (!imageUrl) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    // Extract object key from the image URL
    const objectKey = extractObjectKeyFromUrl(imageUrl);
    
    if (!objectKey) {
      return res.status(400).json({ error: 'Failed to extract object key from URL' });
    }

    // Extract filename from the key
    const keyParts = objectKey.split('/');
    const filename = keyParts[keyParts.length - 1];

    const getCommand = new GetObjectCommand({ 
      Bucket: bucket, 
      Key: objectKey,
      ResponseContentDisposition: `attachment; filename="${filename}"`
    });

    const downloadUrl = await getSignedUrl(s3Client, getCommand, { expiresIn: 60 * 5 }); // 5 minutes

    return res.status(200).json({
      downloadUrl
    });
  } catch (error: any) {
    // console.error('R2 download URL error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to create download URL' });
  }
}

