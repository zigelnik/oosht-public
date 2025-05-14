import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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

  // Define base navigation items
  const baseNavItems = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/events', label: 'Events' },
    { href: '/events/album', label: 'Album Generation' },
    { href: '/packages', label: 'Packages' },
    { href: '/settings', label: 'Settings' },
    // Admin panel is handled separately below
  ];

  // Conditionally add admin panel item
  const navItems = [...baseNavItems];
  // --- Add logging before the check ---
  // console.log(`Sidebar Check: User exists? ${!!user}, Role === 'admin'? ${role === 'admin'}, Role value: ${role}`);
  // ---
  if (user && role === 'admin') { // Check if user exists and role is admin
    navItems.push({ href: '/admin', label: 'Admin Panel' });
  }


  // Basic styles (consider moving to a CSS module or styled-components)
  const sidebarStyle: React.CSSProperties = {
    position: 'fixed', // Or 'absolute' depending on layout needs
    top: 0,
    left: isOpen ? 0 : '-250px', // Slide in/out effect
    width: '250px',
    height: '100vh',
    backgroundColor: '#f8f9fa', // Example background color
    padding: '1rem',
    transition: 'left 0.3s ease-in-out',
    zIndex: 1000, // Ensure it's above other content
    borderRight: '1px solid #dee2e6', // Example border
    display: 'flex',
    flexDirection: 'column',
  };

  const toggleButtonStyle: React.CSSProperties = {
    position: 'fixed', // Keep button fixed even when sidebar is closed
    top: '1rem',
    left: isOpen ? '260px' : '1rem', // Adjust position based on sidebar state
    zIndex: 1001, // Above the sidebar
    background: 'none',
    border: 'none',
    fontSize: '1.5rem', // Adjust size as needed
    cursor: 'pointer',
    transition: 'left 0.3s ease-in-out',
  };

   const navLinkStyle: React.CSSProperties = {
    display: 'block',
    padding: '0.75rem 1rem',
    color: '#343a40',
    textDecoration: 'none',
    borderRadius: '4px',
    marginBottom: '0.5rem',
  };

   const activeNavLinkStyle: React.CSSProperties = { // Example active style
     ...navLinkStyle,
     backgroundColor: '#e9ecef',
     fontWeight: 'bold',
   };

  // --- Style for Logout Button ---
  const logoutButtonStyle: React.CSSProperties = {
      display: 'block',
      width: '100%', // Make button fill width
      padding: '0.75rem 1rem',
      marginTop: 'auto', // Push to the bottom
      marginBottom: '1rem', // Add some space at the very bottom
      color: '#dc3545', // Example danger color
      backgroundColor: 'transparent',
      border: '1px solid #dc3545',
      borderRadius: '4px',
      textAlign: 'center',
      textDecoration: 'none',
      cursor: 'pointer',
      fontWeight: 'bold',
  };
  // --- End of Style ---

  // Don't render the sidebar toggle or nav until auth state is loaded
  if (loading) {
    return <div style={{ width: '250px', height: '100vh', backgroundColor: '#f8f9fa' }} />;
  }

  // Don't render sidebar if user is not logged in (optional, depends on desired UX)
  // if (!user) {
  //    return null;
  // }

  // Add logging inside the return statement before the navItems.map
  if (user && !loading) { // Only log when relevant data might be present
     console.log("Sidebar Rendering Nav Items:", navItems.map(item => item.label));
  }

  return (
    <>
      {/* Toggle Button - Only show if user is logged in */}
      {user && (
          <button onClick={toggleSidebar} style={toggleButtonStyle} aria-label="Toggle Sidebar">
          {/* You can use an icon library here */}
          {/* {isOpen ? <FiX /> : <FiMenu />} */}
          {isOpen ? '✕' : '☰'} {/* Basic text icons */}
        </button>
      )}


      {/* Sidebar Navigation - Only show if user is logged in */}
       {user && (
         <nav style={sidebarStyle}>
            <h2 style={{ marginBottom: '2rem', borderBottom: '1px solid #ccc', paddingBottom: '0.5rem' }}>Menu</h2>
            <ul>
              {navItems.map((item) => (
                 // The conditional logic is now handled when building navItems array
                <li key={item.href} style={{ listStyle: 'none' }}>
                  <Link href={item.href} passHref legacyBehavior>
                     <a style={navLinkStyle} onClick={() => setIsOpen(false)}>{item.label}</a>
                  </Link>
                </li>
              ))}
            </ul>
             {/* Optional: Add Logout button or other elements at the bottom */}
             {/* <button style={{marginTop: 'auto'}}>Logout</button> */}
             {/* --- Add Logout Button --- */}
             <button onClick={handleLogout} style={logoutButtonStyle}>
                Logout
             </button>
             {/* --- End of Logout Button --- */}
          </nav>
       )}
    </>
  );
};

export default Sidebar; 