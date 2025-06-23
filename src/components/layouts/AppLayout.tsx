import React from 'react';

interface AppLayoutProps {
  children: React.ReactNode;
}

// Simplified layout: Sidebar is now globally rendered in _app.tsx to persist between pages.
// This component now simply returns its children to prevent duplicate sidebars.
const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return <>{children}</>;
};

export default AppLayout; 