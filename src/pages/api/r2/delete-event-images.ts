import type { NextApiRequest, NextApiResponse } from 'next';
import { S3Client, ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';

type Data =
  | { error: string }
  | { success: boolean; deleted: number; errors: string[] };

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

/**
 * Delete all objects with a given prefix (eventId)
 * This is more reliable than collecting URLs from Firestore posts
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', 'DELETE');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server. Check CF_R2_ACCESS_KEY, CF_R2_SECRET_KEY, endpoint, and bucket.' });
  }

  try {
    const { eventId } = req.body as { eventId: string };
    
    if (!eventId) {
      return res.status(400).json({ error: 'Event ID is required' });
    }

    // List all objects with the eventId prefix
    const prefix = `${eventId}/`;
    let allObjects: string[] = [];
    let continuationToken: string | undefined;

    do {
      const listCommand = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken
      });

      const listResponse = await s3Client.send(listCommand);
      
      if (listResponse.Contents) {
        const keys = listResponse.Contents.map(obj => obj.Key || '').filter(Boolean);
        allObjects = allObjects.concat(keys);
      }

      continuationToken = listResponse.NextContinuationToken;
    } while (continuationToken);

    if (allObjects.length === 0) {
      return res.status(200).json({ success: true, deleted: 0, errors: [] });
    }

    // Delete objects in batches of 1000 (S3 limit)
    const errors: string[] = [];
    let deleted = 0;

    for (let i = 0; i < allObjects.length; i += 1000) {
      const batch = allObjects.slice(i, i + 1000);
      
      try {
        const deleteCommand = new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: batch.map(key => ({ Key: key }))
          }
        });

        const deleteResponse = await s3Client.send(deleteCommand);
        
        if (deleteResponse.Deleted) {
          deleted += deleteResponse.Deleted.length;
        }

        if (deleteResponse.Errors && deleteResponse.Errors.length > 0) {
          deleteResponse.Errors.forEach(error => {
            errors.push(`Failed to delete ${error.Key}: ${error.Message || 'Unknown error'}`);
          });
        }
      } catch (batchError: any) {
        errors.push(`Batch deletion error: ${batchError?.message || 'Unknown error'}`);
      }
    }

    return res.status(200).json({ 
      success: true, 
      deleted, 
      errors: errors.length > 0 ? errors : [] 
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Failed to delete event images' });
  }
}
