import Link from 'next/link';
import { useRouter } from 'next/router';
import { auth } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';

export default function VendorNav() {
  const router = useRouter();
  const { user } = useAuth();

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      router.push('/vendor');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        <Link href="/vendor" style={styles.logo}>
          פורטל ספקים
        </Link>
        
        {user && (
          <div style={styles.actions}>
            <span style={styles.email}>{user.email}</span>
            <button onClick={handleSignOut} style={styles.signOutButton}>
              התנתק
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

const styles: Record<string, React.CSSProperties> = {
  nav: {
    backgroundColor: '#311F62',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '16px 24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: 'white',
    textDecoration: 'none',
    direction: 'rtl',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  email: {
    color: '#ddd',
    fontSize: '14px',
  },
  signOutButton: {
    padding: '8px 16px',
    backgroundColor: 'transparent',
    border: '1px solid white',
    color: 'white',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold',
    transition: 'all 0.2s',
  },
};

