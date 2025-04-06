/**
 * Floating Action Button component displayed on the live feed page.
 * A circular button fixed at the bottom-right of the screen that opens
 * the post creation modal when clicked.
 */
import React from 'react';
import { floatingActionButtonStyle } from '@/styles/liveFeed';

interface FloatingActionButtonProps {
  onClick: () => void;
  primaryColor?: string;
}

const FloatingActionButton = ({ onClick, primaryColor = '#4CAF50' }: FloatingActionButtonProps) => {
  return (
    <button
      onClick={onClick}
      style={{
        ...floatingActionButtonStyle,
        backgroundColor: primaryColor,
      }}
      aria-label="Create new post"
    >
      +
    </button>
  );
};

export default FloatingActionButton; 