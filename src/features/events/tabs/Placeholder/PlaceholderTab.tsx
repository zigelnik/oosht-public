/**
 * Placeholder Tab Component
 * 
 * This component provides a simple placeholder for features that
 * are planned but not yet implemented. It displays a friendly message
 * to the user indicating that the feature is coming soon. The title
 * prop allows customizing the message for different feature areas.
 */

import React from 'react';

interface PlaceholderTabProps {
  title: string;
}

const PlaceholderTab: React.FC<PlaceholderTabProps> = ({ title }) => {
  return (
    <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>
      {title} features coming soon
    </div>
  );
};

export default PlaceholderTab; 