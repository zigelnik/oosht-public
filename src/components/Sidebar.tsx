import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth'; // Import the useAuth hook
import { auth } from '@/lib/firebaseConfig'; // Import auth instance
import { signOut } from 'firebase/auth'; // Import signOut function
import { useRouter } from 'next/router'; // Import useRouter
// Optional: Import an icon library if you have one, e.g., react-icons
// import { FiMenu, FiX } from 'react-icons/fi';

const Sidebar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false); // State to manage sidebar visibility
  const { user, role, loading } = useAuth(); // Get user and role from auth hook
  const router = useRouter(); // Initialize router

  // --- Add this useEffect for logging ---
  useEffect(() => {
    console.log("Sidebar Auth State:", { loading, user: !!user, role });
  }, [loading, user, role]);
  // --- End of logging ---

  // --- Add Logout Handler ---
  const handleLogout = async () => {
    try {
      await signOut(auth);
      console.log("User signed out successfully");
      setIsOpen(false); // Close sidebar on logout
      router.push('/'); // Redirect to index page
    } catch (error) {
      console.error("Error signing out: ", error);
      // Handle logout errors, e.g., display a message to the user
    }
  };
  // --- End of Logout Handler ---

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  // Define base navigation items with Hebrew labels
  const baseNavItems = [
    { href: '/dashboard', label: 'עמוד הבית', icon: '' },
    { href: '/events', label: 'ניהול אירועים', icon: '' },
    { href: '/albums', label: 'אלבומים', icon: '' },
    { href: '/packages', label: 'חבילות', icon: '👑' },
    { href: '/settings', label: 'הגדרות', icon: '' },
  ];

  // Conditionally add admin panel item
  const navItems = [...baseNavItems];
  if (user && role === 'admin') { // Check if user exists and role is admin
    navItems.push({ href: '/admin', label: 'Admin Panel', icon: '' });
  }

  // Updated styles to match the purple design
  const sidebarStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: isOpen ? 0 : '-280px', // Increased width
    width: '280px',
    height: '100vh',
    background: '#5651ab', // Purple gradient
    padding: '0',
    transition: 'left 0.3s ease-in-out',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Arial, sans-serif',
    direction: 'rtl', // Right-to-left for Hebrew
  };

  const toggleButtonStyle: React.CSSProperties = {
    position: 'fixed',
    top: '1rem',
    left: isOpen ? '290px' : '1rem',
    zIndex: 1001,
    background: '#6B5B95',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    transition: 'left 0.3s ease-in-out',
    color: 'white',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  const headerStyle: React.CSSProperties = {
    padding: '2rem 1.5rem 1rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
    marginBottom: '1rem',
  };

  const titleStyle: React.CSSProperties = {
    color: 'white',
    fontSize: '1.5rem',
    fontWeight: 'bold',
    margin: 0,
    textAlign: 'center',
  };

  const navListStyle: React.CSSProperties = {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    flex: 1,
  };

  const navItemStyle: React.CSSProperties = {
    marginBottom: '0.5rem',
  };

  const navLinkStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    padding: '1rem 1.5rem',
    color: 'white',
    textDecoration: 'none',
    fontSize: '1.1rem',
    transition: 'background-color 0.2s ease',
    gap: '0.5rem',
  };

  const activeNavLinkStyle: React.CSSProperties = {
    ...navLinkStyle,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  };

  const brandingStyle: React.CSSProperties = {
    padding: '2rem 1.5rem',
    textAlign: 'center',
    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
  };

  const logoContainerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '2rem',
  };

  const logoutButtonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 'calc(100% - 2rem)',
    margin: '0 1rem 1rem',
    padding: '0.75rem 1rem',
    color: 'white',
    backgroundColor: 'transparent',
    border: '2px solid #dc3545',
    borderRadius: '25px',
    textAlign: 'center',
    textDecoration: 'none',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '1rem',
    transition: 'all 0.2s ease',
    gap: '0.5rem',
  };

  const logoutButtonHoverStyle: React.CSSProperties = {
    backgroundColor: '#dc3545',
  };

  // Don't render the sidebar toggle or nav until auth state is loaded
  if (loading) {
    return <div style={{ width: '280px', height: '100vh', backgroundColor: '#6B5B95' }} />;
  }

  // Add logging inside the return statement before the navItems.map
  if (user && !loading) { // Only log when relevant data might be present
     console.log("Sidebar Rendering Nav Items:", navItems.map(item => item.label));
  }

  return (
    <>
      {/* Toggle Button - Only show if user is logged in */}
      {user && (
          <button onClick={toggleSidebar} style={toggleButtonStyle} aria-label="Toggle Sidebar">
          {isOpen ? '✕' : '☰'}
        </button>
      )}

      {/* Sidebar Navigation - Only show if user is logged in */}
       {user && (
         <nav style={sidebarStyle}>
            <div style={headerStyle}>
              <h2 style={titleStyle}>תפריט צד</h2>
            </div>
            
            <ul style={navListStyle}>
              {navItems.map((item, index) => (
                <li key={item.href + index} style={navItemStyle}>
                  <Link href={item.href} passHref legacyBehavior>
                     <a 
                       style={router.pathname === item.href ? activeNavLinkStyle : navLinkStyle} 
                       onClick={() => setIsOpen(false)}
                       onMouseEnter={(e) => {
                         if (router.pathname !== item.href) {
                           e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                         }
                       }}
                       onMouseLeave={(e) => {
                         if (router.pathname !== item.href) {
                           e.currentTarget.style.backgroundColor = 'transparent';
                         }
                       }}
                     >
                       <span>{item.label}</span>
                       {item.icon && <span style={{ marginLeft: '0.5rem' }}>{item.icon}</span>}
                     </a>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Branding Section */}
            <div style={brandingStyle}>
              <div style={logoContainerStyle}>
                <Image 
                  src="/assets/oosht_logo.svg" 
                  alt="Oosht Logo" 
                  width={120} 
                  height={45}
                />
              </div>
              
              {/* Logout Button */}
              <button 
                onClick={handleLogout} 
                style={logoutButtonStyle}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#dc3545';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Image 
                  src="/assets/logout.svg" 
                  alt="Logout" 
                  width={16} 
                  height={16}
                />
                התנתקות
              </button>
            </div>
          </nav>
       )}
    </>
  );
};

export default Sidebar; 