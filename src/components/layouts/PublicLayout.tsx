import React from 'react';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  return (
    <div className="public-layout">
      {/* You can add common elements like a header or footer here */}
      <main>{children}</main>
      {/* Or here */}
    </div>
  );
};

export default PublicLayout; 