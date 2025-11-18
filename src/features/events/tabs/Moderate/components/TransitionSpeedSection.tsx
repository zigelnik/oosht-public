/**
 * Transition Speed Section Component
 */

import React, { useState, useEffect } from 'react';
import { sectionStyle, toggleContainerStyle } from '../styles';

interface TransitionSpeedSectionProps {
  imageTransitionSpeed: number;
  onTransitionSpeedChange: (value: number) => void;
}

export const TransitionSpeedSection: React.FC<TransitionSpeedSectionProps> = ({
  imageTransitionSpeed,
  onTransitionSpeedChange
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
      <h3 style={{ marginBottom: '15px', fontFamily: 'Assistant, sans-serif' }}>מהירות מעבר בין תמונות</h3>
      <div style={{ ...toggleContainerStyle, flexDirection: 'column', alignItems: 'flex-start', gap: '15px' }}>
        <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', direction: 'rtl' }}>
          <label style={{ fontSize: '16px', fontWeight: 'bold', textAlign: 'right', fontFamily: 'Assistant, sans-serif' }}>
            זמן מעבר בין תמונות (שניות):
          </label>
          <input
            type="number"
            min="0.5"
            max="30"
            step="0.5"
            value={(imageTransitionSpeed / 1000).toFixed(1)}
            onChange={(e) => {
              const seconds = parseFloat(e.target.value) || 2;
              onTransitionSpeedChange(seconds * 1000);
            }}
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
          <span style={{ fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>שניות</span>
        </div>
        <p style={{ margin: '0', fontSize: '13px', color: '#666', textAlign: 'right', width: '100%', fontFamily: 'Assistant, sans-serif' }}>
          הגדר את הזמן בין מעברי תמונות בקרוסלה. טווח: 0.5 עד 30 שניות (ברירת מחדל: 2 שניות).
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

