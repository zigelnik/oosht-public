/**
 * QR Code Section Component
 */

import React from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { EventData } from '../../../types';
import { qrContainerStyle } from '../styles';
import { styles } from '../../../styles';

interface QRCodeSectionProps {
  event: EventData | null;
  liveFeedUrl: string;
}

export const QRCodeSection: React.FC<QRCodeSectionProps> = ({ event, liveFeedUrl }) => {
  if (!liveFeedUrl) return null;

  return (
    <div style={qrContainerStyle}>
      <QRCodeSVG value={liveFeedUrl} size={150} />
      <Link href={`/live/${event?.id}`} target="_blank" rel="noopener noreferrer">
        <button type="button" style={{
          ...styles.viewButton,
          padding: '10px 24px',
          fontSize: '14px',
          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
          כניסה לדף האירוע
        </button>
      </Link>
    </div>
  );
};

