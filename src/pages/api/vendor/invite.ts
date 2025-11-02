/**
 * Vendor Invite API Endpoint
 * 
 * Creates a vendor invite and sends an email with a magic link
 * POST /api/vendor/invite
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { Timestamp } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';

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
 * Send invite email using Gmail SMTP
 */
async function sendInviteEmail(
  email: string, 
  token: string, 
  eventId: string,
  requestOrigin?: string
): Promise<void> {
  // Get base URL with priority: custom env -> request origin -> Vercel URL -> localhost
  const baseUrl = 
    process.env.BASE_URL ||                                                    // 1. Custom BASE_URL (no NEXT_PUBLIC prefix!)
    requestOrigin ||                                                           // 2. Request origin from headers
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||  // 3. Vercel's auto URL
    'http://localhost:3000';                                                   // 4. Localhost fallback
  
  const acceptUrl = `${baseUrl}/vendor/accept?token=${token}`;
  
  // console.log('🔗 Invite link base URL:', baseUrl);
  // console.log('🔗 Request origin:', requestOrigin);
  // console.log('🔗 VERCEL_URL:', process.env.VERCEL_URL);
  // console.log('🔗 BASE_URL:', process.env.BASE_URL);

  try {
    // Create transporter using Gmail SMTP
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.GMAIL_USER, // Your Gmail address
        pass: process.env.GMAIL_APP_PASSWORD, // Your Gmail App Password
      },
    });

    // Email HTML template
    const htmlContent = `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <h2 style="color: #311F62; margin-bottom: 20px;">הוזמנת להיות ספק באירוע!</h2>
          <p style="color: #666; line-height: 1.6; font-size: 16px;">
            שלום,<br/><br/>
            קיבלת הזמנה להצטרף כספק לאירוע. כספק, תוכל להעלות תמונות ותכנים לאירוע.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${acceptUrl}" 
               style="display: inline-block; padding: 15px 40px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">
                קבל הזמנה ✓   
            </a>
          </div>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #666; font-size: 14px; margin: 0; line-height: 1.6;">
              <strong>או העתק את הקישור הבא לדפדפן:</strong><br/>
              <a href="${acceptUrl}" style="color: #4CAF50; word-break: break-all;">${acceptUrl}</a>
            </p>
          </div>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;" />
          
          <p style="color: #999; font-size: 12px; line-height: 1.6;">
            <strong>שימו לב:</strong> ההזמנה תפוג תוך 24 שעות.<br/>
            אם לא ביקשת הזמנה זו, אנא התעלם מהודעה זו.
          </p>
        </div>
      </div>
    `;

    // Plain text fallback
    const textContent = `
הוזמנת להיות ספק באירוע!

קיבלת הזמנה להצטרף כספק לאירוע. כספק, תוכל להעלות תמונות ותכנים לאירוע.

לקבלת ההזמנה, לחץ על הקישור הבא:
${acceptUrl}

ההזמנה תפוג תוך 24 שעות.
אם לא ביקשת הזמנה זו, אנא התעלם מהודעה זו.
    `;

    // Send email
    const info = await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || 'Event Manager'}" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: 'הוזמנת להיות ספק באירוע 🎉',
      text: textContent,
      html: htmlContent,
    });

    // console.log('✅ Invite email sent successfully:', info.messageId);
    // console.log('📧 Email sent to:', email);
  } catch (error: any) {
    // console.error('❌ Error sending email via Gmail SMTP:', error);
    throw new Error(`Failed to send invite email: ${error.message}`);
  }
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

    // Get the request origin for building the invite URL
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const requestOrigin = host ? `${protocol}://${host}` : undefined;

    // Generate secure token
    const token = generateInviteToken();
    
    // Calculate expiration date (24 hours from now)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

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

    // Send invite email with the request origin
    try {
      await sendInviteEmail(email, token, eventId, requestOrigin);
    } catch (emailError) {
      // console.error('Error sending email:', emailError);
      // Don't fail the entire request if email fails
      // The invite is still created in the database
    }

    return res.status(200).json({ 
      success: true,
      inviteId: inviteRef.id
    });

  } catch (error: any) {
    // console.error('Error creating vendor invite:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to create vendor invite' 
    });
  }
}

