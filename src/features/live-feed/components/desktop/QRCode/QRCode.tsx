/**
 * QR Code component for displaying event QR code with toggle and fullscreen controls.
 * Shows QR code for authenticated event managers with toggle button and fullscreen functionality.
 */
import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface QRCodeProps {
  eventId: string;
  isAuthenticated: boolean;
  routePath?: string; // Optional route path, defaults to '/live2'
  styles: {
    qrCodeContainer: string;
    hidden: string;
    sizeControls: string;
    sizeButton: string;
    qrToggleButton: string;
    expanded: string;
    fullscreenButton: string;
  };
}

const QRCode: React.FC<QRCodeProps> = ({ eventId, isAuthenticated, routePath = '/live2', styles }) => {
  const [showQRCode, setShowQRCode] = useState(true);
  const [pageUrl, setPageUrl] = useState('');
  const [qrSize, setQrSize] = useState(120);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Get current page URL for QR code - dynamically based on current domain
  useEffect(() => {
    if (typeof window !== 'undefined' && eventId) {
      // Always use the current domain for the QR code
      const currentOrigin = window.location.origin;
      setPageUrl(`${currentOrigin}${routePath}/${eventId}`);
    }
  }, [eventId, routePath]);

  // Handle QR code size adjustments
  const increaseQrSize = () => {
    setQrSize(prevSize => Math.min(prevSize + 20, 250)); // Maximum size of 250px
  };

  const decreaseQrSize = () => {
    setQrSize(prevSize => Math.max(prevSize - 20, 90)); // Minimum size of 90px
  };

  // Fullscreen functionality
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Only show QR code for authenticated users
  if (!isAuthenticated || !pageUrl) {
    return null;
  }

  return (
    <>
      <div className={`${styles.qrCodeContainer} ${!showQRCode ? styles.hidden : ''}`}>
        <QRCodeSVG value={pageUrl} size={qrSize} />
        
        {/* Size controls */}
        <div className={styles.sizeControls}>
          {/* adjust size of QR code  -------------------

          <button 
            className={styles.sizeButton}
            onClick={decreaseQrSize}
            disabled={qrSize <= 90}
            aria-label="Decrease QR code size"
          >
            −
          </button>
          <button 
            className={styles.sizeButton}
            onClick={increaseQrSize}
            disabled={qrSize >= 250}
            aria-label="Increase QR code size"
          >
            +
          </button>
          ------------------
          */}

        </div>
      </div>
      <button 
        className={`${styles.qrToggleButton} ${showQRCode ? styles.expanded : ''}`}
        onClick={() => setShowQRCode(!showQRCode)}
        aria-label={showQRCode ? "Hide QR Code" : "Show QR Code"}
      >
        {showQRCode ? '←' : '→'}
      </button>

      {/* Fullscreen Toggle Button */}
      <button 
        className={styles.fullscreenButton}
        onClick={toggleFullscreen}
    //    aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
    //    title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
      >
        {isFullscreen ? '✕' : '⛶'}
      </button>
    </>
  );
};

export default QRCode;

