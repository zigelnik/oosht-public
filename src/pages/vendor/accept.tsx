/**
 * Vendor Invite Accept Page
 * 
 * Handles vendor invite acceptance via magic link
 * Route: /vendor/accept?token=XYZ
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import LoadingState from '@/components/LoadingState';

export default function VendorAcceptPage() {
  const router = useRouter();
  const { token } = router.query;
  const { user, loading: authLoading } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<any>(null);
  const [accepting, setAccepting] = useState(false);

  // Step 1: Validate token when page loads
  useEffect(() => {
    if (router.isReady && token) {
      validateToken();
    }
  }, [router.isReady, token]);

  // Step 2: If user is authenticated and we have valid invite, accept it
  useEffect(() => {
    if (!authLoading && user && inviteData && !accepting) {
      acceptInvite();
    }
  }, [authLoading, user, inviteData]);

  /**
   * Validate the invite token
   */
  const validateToken = async () => {
    if (!token || typeof token !== 'string') {
      setError('Invalid invite link');
      setLoading(false);
      return;
    }

    try {
      // Fetch invite data from Firestore using the token
      const response = await fetch('/api/vendor/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, validate: true })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid invite');
      }

      setInviteData(data.invite);
      setLoading(false);
    } catch (err: any) {
      console.error('Error validating token:', err);
      setError(err.message || 'Failed to validate invite');
      setLoading(false);
    }
  };

  /**
   * Accept the invite (called after user is authenticated)
   */
  const acceptInvite = async () => {
    if (!user || !token || accepting) return;

    setAccepting(true);
    setError(null);

    try {
      const response = await fetch('/api/vendor/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token,
          userId: user.uid,
          accept: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to accept invite');
      }

      // Success! Redirect to vendor dashboard for this event
      router.push(`/vendor/${data.eventId}`);
    } catch (err: any) {
      console.error('Error accepting invite:', err);
      setError(err.message || 'Failed to accept invite');
      setAccepting(false);
    }
  };

  // Show loading state
  if (loading || authLoading) {
    return <LoadingState srText="מאמת הזמנה..." />;
  }

  // Show error state
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.errorIcon}>⚠️</div>
          <h1 style={styles.title}>שגיאה</h1>
          <p style={styles.error}>{error}</p>
          <Link href="/login" style={styles.link}>
            חזור למסך הכניסה
          </Link>
        </div>
      </div>
    );
  }

  // If not authenticated, show login prompt
  if (!user && inviteData) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>📧</div>
          <h1 style={styles.title}>הוזמנת להיות ספק</h1>
          <p style={styles.description}>
            קיבלת הזמנה להצטרף כספק לאירוע.
          </p>
          <p style={styles.description}>
            כדי להמשיך, נדרש להתחבר או ליצור חשבון.
          </p>
          
          <div style={styles.buttonGroup}>
            <Link 
              href={`/vendor?redirect=/vendor/accept?token=${token}`}
              style={styles.primaryButton}
            >
              התחבר כספק
            </Link>
          </div>
          
          <p style={styles.note}>
            לאחר ההתחברות, תועבר אוטומטית לאירוע.
          </p>
        </div>
      </div>
    );
  }

  // If accepting invite
  if (accepting) {
    return <LoadingState srText="מצטרף לאירוע..." />;
  }

  // Fallback (shouldn't reach here normally)
  return <LoadingState srText="מעבד..." />;
}

// Styles
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    padding: '20px',
    fontFamily: 'Assistant, sans-serif'
  },
  card: {
    backgroundColor: 'white',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: '500px',
    width: '100%',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    textAlign: 'center'
  },
  icon: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  errorIcon: {
    fontSize: '64px',
    marginBottom: '20px'
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#311F62',
    marginBottom: '16px',
    direction: 'rtl'
  },
  description: {
    fontSize: '16px',
    color: '#666',
    marginBottom: '12px',
    lineHeight: '1.6',
    direction: 'rtl'
  },
  error: {
    fontSize: '16px',
    color: '#f44336',
    marginBottom: '20px',
    direction: 'rtl'
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px',
    marginTop: '24px',
    marginBottom: '20px',
    flexDirection: 'column'
  },
  primaryButton: {
    display: 'block',
    padding: '14px 28px',
    backgroundColor: '#311F62',
    color: 'white',
    textDecoration: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    cursor: 'pointer'
  },
  secondaryButton: {
    display: 'block',
    padding: '14px 28px',
    backgroundColor: '#f5066b',
    color: 'white',
    textDecoration: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    transition: 'background-color 0.2s',
    cursor: 'pointer'
  },
  link: {
    color: '#4CAF50',
    textDecoration: 'none',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  note: {
    fontSize: '14px',
    color: '#999',
    marginTop: '16px',
    direction: 'rtl'
  }
};

