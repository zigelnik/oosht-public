import type { NextApiRequest, NextApiResponse } from 'next';

// Creates a direct-upload URL for Cloudflare Images
// Docs: https://developers.cloudflare.com/images/cloudflare-images/upload-images/direct-creator-upload/

type Success = {
  uploadURL: string;
  id: string; // request ID from Cloudflare (not the image id)
};

type Failure = { error: string };

export default async function handler(req: NextApiRequest, res: NextApiResponse<Success | Failure>) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const accountId = process.env.CF_ACCOUNT_ID as string | undefined; // Cloudflare account ID
  const apiToken = process.env.CF_API_TOKEN as string | undefined; // token with Images write permissions

  if (!accountId || !apiToken) {
    return res.status(500).json({ error: 'Cloudflare Images is not configured' });
  }

  try {
    const body: { metadata?: Record<string, any>; filename?: string } = req.body || {};
    const payload: any = {};
    if (body.filename) payload.filename = body.filename;
    if (body.metadata && Object.keys(body.metadata).length > 0) payload.metadata = body.metadata;

    const cfResp = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v2/direct_upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const json = await cfResp.json();
    if (!json?.success) {
      const msg = json?.errors?.[0]?.message || 'Failed to create direct upload URL';
      console.error('Cloudflare Images error:', json);
      return res.status(500).json({ error: msg });
    }

    return res.status(200).json({ uploadURL: json.result.uploadURL, id: json.result.id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Unexpected server error' });
  }
}


