/**
 * Live Feed Section Component
 * 
 * This component renders the live feed sharing section for events,
 * allowing users to share the live feed URL with guests. It includes
 * features for copying the link, viewing the live feed, and displaying
 * a QR code that can be scanned. The component handles its own state
 * for showing/hiding the QR code.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { styles } from './styles';
import { EventData } from './types';

interface LiveFeedSectionProps {
  event: EventData;
}

const LiveFeedSection: React.FC<LiveFeedSectionProps> = ({ event }) => {
  const [showQRCode, setShowQRCode] = useState(false);
  const [currentLiveFeedUrl, setCurrentLiveFeedUrl] = useState('');

  // Generate live feed URL dynamically based on current domain
  useEffect(() => {
    if (event?.id && typeof window !== 'undefined') {
      const currentOrigin = window.location.origin;
      setCurrentLiveFeedUrl(`${currentOrigin}/live/${event.id}`);
    }
  }, [event?.id]);

  if (!event) return null;

  return (
    <div style={{ marginTop: '30px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
      <h3>Live Feed</h3>
      <p>Share this link with your guests:</p>
      <div style={styles.liveFeedLinkBox}>
        {currentLiveFeedUrl}
      </div>
      
      <div style={{ display: 'flex', marginBottom: '15px' }}>
        <button 
          onClick={() => {
            navigator.clipboard.writeText(currentLiveFeedUrl);
            alert('Link copied to clipboard!');
          }}
          style={styles.copyButton}
        >
          Copy Link
        </button>
        <Link href={`/live/${event.id}`} target="_blank" rel="noopener noreferrer">
          <button style={styles.viewButton}>
            View Live Feed
          </button>
        </Link>
      </div>
      
      <button 
        onClick={() => setShowQRCode(!showQRCode)}
        style={styles.qrButton}
      >
        {showQRCode ? 'Hide QR Code' : 'Show QR Code'}
      </button>
      
      {showQRCode && (
        <div style={{ marginTop: '15px', textAlign: 'center' }}>
          <QRCodeSVG value={currentLiveFeedUrl} size={200} />
        </div>
      )}
    </div>
  );
};

export default LiveFeedSection; 