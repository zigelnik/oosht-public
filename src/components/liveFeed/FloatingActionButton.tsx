/**
 * Floating Action Button component displayed on the live feed page.
 * A circular button fixed at the bottom-right of the screen that opens
 * the post creation modal when clicked.
 */
import React from 'react';

interface FloatingActionButtonProps {
  onClick: () => void;
  primaryColor?: string;
}

const FloatingActionButton = ({ onClick, primaryColor = '#4CAF50' }: FloatingActionButtonProps) => {
  const fabButtonStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: primaryColor,
    color: 'white',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: '30px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
    cursor: 'pointer',
    border: 'none',
    zIndex: 1000
  };

  return (
    <button 
      style={fabButtonStyle}
      onClick={onClick}
      aria-label="Create post"
    >
      +
    </button>
  );
};

export default FloatingActionButton; 