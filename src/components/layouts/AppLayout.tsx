import React from 'react';
import Sidebar from '../Sidebar';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  const mainContentStyle: React.CSSProperties = {
    paddingTop: '1rem',
    paddingLeft: '270px',
    paddingRight: '1rem',
    transition: 'padding-left 0.3s ease-in-out',
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main style={mainContentStyle}>
        {children}
      </main>
    </div>
  );
};

export default AppLayout; 