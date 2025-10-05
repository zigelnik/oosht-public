import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.status(410).json({ error: 'Cloudflare Images direct upload is disabled. Use R2 upload-url API.' });
}


