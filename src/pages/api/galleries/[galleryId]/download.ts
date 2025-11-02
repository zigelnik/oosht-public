import type { NextApiRequest, NextApiResponse } from 'next';
import archiver from 'archiver';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

// Type definition for post data
interface PostData {
  id: string;
  imageUrl?: string;
  guestName?: string;
  type?: string;
  status?: string;
  eventId?: string;
  createdAt?: any;
  [key: string]: any;
}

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

// RFC 5987 encoding for UTF-8 filenames
function encodeRFC5987ValueChars(str: string) {
  return encodeURIComponent(str)
    .replace(/['()]/g, escape)
    .replace(/\*/g, '%2A');
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { galleryId } = req.query;

  if (!galleryId || typeof galleryId !== 'string') {
    return res.status(400).json({ error: 'Invalid gallery ID' });
  }

  if (!s3Client) {
    return res.status(500).json({ error: 'R2 is not configured on the server' });
  }

  try {
    // Fetch event data
    const eventDocRef = doc(db, 'events', galleryId);
    const eventDoc = await getDoc(eventDocRef);

    if (!eventDoc.exists()) {
      return res.status(404).json({ error: 'Gallery not found' });
    }

    const eventData = eventDoc.data();
    const eventName = eventData.name || 'gallery';

    // Fetch approved image posts
    const postsRef = collection(db, 'posts');
    const postsQuery = query(
      postsRef,
      where('eventId', '==', galleryId),
      where('type', '==', 'image'),
      where('status', '==', 'approved')
    );

    const snapshot = await getDocs(postsQuery);
    const posts: PostData[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as PostData));

    if (posts.length === 0) {
      return res.status(404).json({ error: 'No photos found' });
    }

    // Set response headers for zip download with UTF-8 and ASCII fallback
    const utf8 = `${eventName}_photos.zip`;
    const ascii = (eventName || 'gallery').normalize('NFKD').replace(/[^\x20-\x7E]/g, '').replace(/["\\]/g, '').trim() || 'gallery';
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${ascii}.zip"; filename*=UTF-8''${encodeRFC5987ValueChars(utf8)}`
    );

    // Create archiver instance
    const archive = archiver('zip', {
      zlib: { level: 9 } // Maximum compression
    });

    // Handle archiver errors
    archive.on('error', (err) => {
      // console.error('Archive error:', err);
      res.status(500).end();
    });

    // Pipe archive to response
    archive.pipe(res);

    // Download and add each image to the archive
    let successCount = 0;
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      
      if (!post.imageUrl) continue;

      try {
        // Extract object key from the image URL
        const objectKey = extractObjectKeyFromUrl(post.imageUrl);
        
        if (!objectKey) {
          // console.error(`Failed to extract object key from URL: ${post.imageUrl}`);
          continue;
        }
        
        // console.log(`Processing image ${i + 1}: URL=${post.imageUrl}, Key=${objectKey}`);

        // Fetch image from R2 using S3 client
        const command = new GetObjectCommand({
          Bucket: bucket,
          Key: objectKey
        });

        const response = await s3Client.send(command);
        
        if (!response.Body) {
          // console.error(`No body returned for image ${i + 1}`);
          continue;
        }

        // Convert the response body to a buffer
        const chunks: Buffer[] = [];
        const stream = response.Body as Readable;
        
        for await (const chunk of stream) {
          chunks.push(Buffer.from(chunk));
        }
        
        const buffer = Buffer.concat(chunks);
        
        // Determine file extension from the object key
        const keyParts = objectKey.split('.');
        const extension = keyParts.length > 1 ? keyParts[keyParts.length - 1] : 'jpg';
        
        // Clean guest name for filename (remove special characters)
        const cleanGuestName = (post.guestName || 'photo')
          .replace(/[^a-zA-Z0-9\u0590-\u05FF\s_-]/g, '')
          .trim() || 'photo';
        
        const filename = `${cleanGuestName}_${i + 1}.${extension}`;

        // Add file to archive
        archive.append(buffer, { name: filename });
        successCount++;
        
        // console.log(`Added image ${i + 1}: ${filename} (extension: ${extension})`);
      } catch (error) {
        // console.error(`Error downloading image ${i + 1}:`, error);
        // Continue with other images
      }
    }

    if (successCount === 0) {
      archive.abort();
      return res.status(500).json({ error: 'Failed to download any images' });
    }

    // Finalize the archive
    await archive.finalize();

  } catch (error) {
    // console.error('Error creating zip archive:', error);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to create archive' });
    }
  }
}

