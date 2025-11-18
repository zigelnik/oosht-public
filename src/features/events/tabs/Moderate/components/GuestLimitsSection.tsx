/**
 * Guest Limits Section Component
 */

import React, { useState, useEffect } from 'react';
import { sectionStyle, toggleContainerStyle } from '../styles';

interface GuestLimitsSectionProps {
  maxPhotoPostsPerGuest: number;
  onLimitChange: (field: 'maxPhotoPostsPerGuest', value: number) => void;
}

export const GuestLimitsSection: React.FC<GuestLimitsSectionProps> = ({
  maxPhotoPostsPerGuest,
  onLimitChange
}) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div style={sectionStyle}>
      <h3 style={{ marginBottom: '15px', fontFamily: 'Assistant, sans-serif' }}>הגבלות העלאה לאורחים</h3>
      <div style={{ ...toggleContainerStyle, flexDirection: 'column', alignItems: 'flex-start', gap: '15px' }}>
        <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', textAlign: 'right', fontFamily: 'Assistant, sans-serif' }}>
            מספר מקסימלי של תמונות לאורח:
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={maxPhotoPostsPerGuest}
            onChange={(e) => onLimitChange('maxPhotoPostsPerGuest', parseInt(e.target.value) || 0)}
            style={{
              width: '80px',
              padding: '8px 12px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '16px',
              textAlign: 'center',
              direction: 'ltr',
              fontFamily: 'Assistant, sans-serif',
              ...(isMobile ? {
                WebkitAppearance: 'textfield' as const,
                MozAppearance: 'textfield' as const,
              } : {}),
            }}
            className={isMobile ? 'mobile-number-input' : ''}
            onFocus={(e) => {
              if (isMobile) {
                e.target.select();
              }
            }}
          />
          <span style={{ fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>תמונות</span>
        </div>
        <p style={{ margin: '0', fontSize: '13px', color: '#666', textAlign: 'right', width: '100%', fontFamily: 'Assistant, sans-serif' }}>
          הערכים שתגדיר כאן יוצגו במסך ההסבר לאורחים בעת הכניסה ללייב צ'אט.
        </p>
      </div>
      {isMobile && (
        <style>{`
          .mobile-number-input::-webkit-inner-spin-button,
          .mobile-number-input::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
          }
          .mobile-number-input {
            -moz-appearance: textfield;
          }
        `}</style>
      )}
    </div>
  );
};

