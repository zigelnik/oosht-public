import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth'; // Import the useAuth hook
// Optional: Import an icon library if you have one, e.g., react-icons
// import { FiMenu, FiX } from 'react-icons/fi';

const Sidebar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false); // State to manage sidebar visibility
  const { user, role, loading } = useAuth(); // Get user and role from auth hook

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  // Define base navigation items
  const baseNavItems = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/events', label: 'Events' },
    { href: '/packages', label: 'Packages' },
    { href: '/settings', label: 'Settings' },
    // Admin panel is handled separately below
  ];

  // Conditionally add admin panel item
  const navItems = [...baseNavItems];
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


  // Don't render the sidebar toggle or nav until auth state is loaded
  if (loading) {
     return null; // Or a loading indicator specifically for the sidebar area
  }

  // Don't render sidebar if user is not logged in (optional, depends on desired UX)
  // if (!user) {
  //    return null;
  // }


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
          </nav>
       )}
    </>
  );
};

export default Sidebar; 