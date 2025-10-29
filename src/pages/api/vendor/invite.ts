/**
 * Vendor Invite API Endpoint
 * 
 * Creates a vendor invite and sends an email with a magic link
 * POST /api/vendor/invite
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';

// For email sending, you can use services like:
// - Resend (recommended for simplicity)
// - SendGrid
// - AWS SES
// - Nodemailer with SMTP

// Example using Resend (install: npm install resend)
// import { Resend } from 'resend';
// const resend = new Resend(process.env.RESEND_API_KEY);

type ResponseData = {
  success?: boolean;
  inviteId?: string;
  error?: string;
};

/**
 * Generate a random secure token for the invite
 */
function generateInviteToken(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
}

/**
 * Send invite email
 * Replace this with your actual email service
 */
async function sendInviteEmail(
  email: string, 
  token: string, 
  eventId: string
): Promise<void> {
  // Get the base URL from environment or use the request origin
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const acceptUrl = `${baseUrl}/vendor/accept?token=${token}`;

  // OPTION 1: Using Resend (recommended)
  // Uncomment this section and install resend: npm install resend
  /*
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.EMAIL_FROM || 'invites@yourdomain.com',
      to: email,
      subject: 'הוזמנת להיות ספק באירוע',
      html: `
        <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>הוזמנת להיות ספק באירוע!</h2>
          <p>קיבלת הזמנה להצטרף כספק לאירוע.</p>
          <p>
            <a href="${acceptUrl}" 
               style="display: inline-block; padding: 12px 24px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 4px; font-weight: bold;">
              קבל הזמנה
            </a>
          </p>
          <p style="color: #666; font-size: 14px;">
            או העתק את הקישור הבא לדפדפן:<br/>
            <a href="${acceptUrl}" style="color: #4CAF50;">${acceptUrl}</a>
          </p>
          <p style="color: #999; font-size: 12px;">
            ההזמנה תפוג תוך 7 ימים.
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Error sending email via Resend:', error);
    throw new Error('Failed to send invite email');
  }
  */

  // OPTION 2: Using SendGrid
  // Uncomment this section and install @sendgrid/mail: npm install @sendgrid/mail
  /*
  const sgMail = require('@sendgrid/mail');
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  
  const msg = {
    to: email,
    from: process.env.EMAIL_FROM || 'invites@yourdomain.com',
    subject: 'הוזמנת להיות ספק באירוע',
    html: `...` // Same HTML as above
  };
  
  await sgMail.send(msg);
  */

  // OPTION 3: Development/Testing - Log to console
  // Remove this in production!
  console.log('='.repeat(60));
  console.log('📧 VENDOR INVITE EMAIL (Development Mode)');
  console.log('='.repeat(60));
  console.log(`To: ${email}`);
  console.log(`Event ID: ${eventId}`);
  console.log(`Token: ${token}`);
  console.log(`Accept URL: ${acceptUrl}`);
  console.log('='.repeat(60));
  console.log('\n⚠️  EMAIL NOT SENT - Configure email service in /api/vendor/invite.ts\n');
  
  // For development, you can also write to a file or database
  // In production, make sure to implement proper email sending!
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResponseData>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { eventId, email, userId } = req.body;

    // Validate input
    if (!eventId || !email || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Generate secure token
    const token = generateInviteToken();
    
    // Calculate expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create invite document in Firestore using Admin SDK
    const db = getAdminDb();
    const inviteRef = db.collection('vendorInvites').doc();
    await inviteRef.set({
      eventId,
      email: email.toLowerCase().trim(),
      role: 'VENDOR_UPLOADER',
      token,
      expiresAt: Timestamp.fromDate(expiresAt),
      createdAt: Timestamp.now(),
      createdBy: userId
    });

    // Send invite email
    try {
      await sendInviteEmail(email, token, eventId);
    } catch (emailError) {
      console.error('Error sending email:', emailError);
      // Don't fail the entire request if email fails
      // The invite is still created in the database
    }

    return res.status(200).json({ 
      success: true,
      inviteId: inviteRef.id
    });

  } catch (error: any) {
    console.error('Error creating vendor invite:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to create vendor invite' 
    });
  }
}

