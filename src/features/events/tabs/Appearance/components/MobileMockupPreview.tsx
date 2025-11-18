/**
 * Mobile Mockup Preview Component
 */

import React from 'react';
import { EventData, EventFormData } from '../../../types';
import { mockupContainerStyle, mockupScreenStyle, mockupCameraStyle } from '../styles';
import { getThemePreviewImage, getBackgroundImageUrl } from '../utils';

interface MobileMockupPreviewProps {
  event: EventData | null;
  formData: EventFormData;
  backgroundPreview?: string;
  logoPreview?: string;
  logoSize: number;
}

export const MobileMockupPreview: React.FC<MobileMockupPreviewProps> = ({
  event,
  formData,
  backgroundPreview,
  logoPreview,
  logoSize
}) => {
  const backgroundUrl = getBackgroundImageUrl(backgroundPreview, formData.designSettings.bgImgUrl);
  const themeImage = getThemePreviewImage(formData.designSettings.theme);

  return (
    <div style={mockupContainerStyle}>
      <div style={mockupCameraStyle} />
      <div style={mockupScreenStyle}>
        {/* Background image layer */}
        {backgroundUrl && (
          <img
            src={backgroundUrl}
            alt="Background"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              zIndex: 1
            }}
          />
        )}
        {/* Theme layer */}
        <img
          src={themeImage}
          alt="Theme preview"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            zIndex: 2
          }}
        />
        {/* Text overlays */}
        <>
          {/* Welcome text */}
          <div style={{
            position: 'absolute',
            textShadow: '0 4px 4px rgba(0, 0, 0, 0.5)',
            top: '43%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#ffffff',
            fontSize: '16px',
            fontWeight: '700',
            textAlign: 'center',
            zIndex: 10,
            fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
            width: '80%',
            lineHeight: '1.2',
            pointerEvents: 'none'
          }}>
            ברוכים הבאים ל{(formData.type || event?.type || 'אירוע')}
          </div>
          {/* Event name */}
          <div style={{
            position: 'absolute',
            top: '52%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#FF066C',
            fontSize: '25px',
            fontWeight: '700',
            textAlign: 'center',
            zIndex: 10,
            fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
            width: '80%',
            lineHeight: '1.2',
            pointerEvents: 'none'
          }}>
            {(formData.name || event?.name || 'שם האירוע')}
          </div>
        </>
        {/* Elegant theme specific overlays */}
        {formData.designSettings.theme === 'אלגנטית' && (
          <>
            {/* Logo */}
            {(logoPreview || formData.designSettings.logoUrl) && (
              <div style={{
                position: 'absolute',
                top: '2%',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 3,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <img
                  src={logoPreview || formData.designSettings.logoUrl}
                  alt="Logo"
                  style={{
                    width: `${logoSize}px`,
                    height: 'auto',
                    maxHeight: '80px',
                    objectFit: 'contain'
                  }}
                />
              </div>
            )}
            {formData.designSettings.topText && (
              <div style={{
                position: 'absolute',
                top: '63%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: '700',
                textAlign: 'center',
                zIndex: 3,
                fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
                width: '80%',
                lineHeight: '1.2'
              }}>
                {formData.designSettings.topText}
              </div>
            )}
            {formData.designSettings.bottomText && (
              <div style={{
                position: 'absolute',
                top: '69%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                color: '#ffffff',
                fontSize: '25px',
                fontWeight: '600',
                textAlign: 'center',
                zIndex: 3,
                fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
                width: '80%',
                lineHeight: '1.2'
              }}>
                {formData.designSettings.bottomText}
              </div>
            )}
          </>
        )}
        {/* Energetic theme specific overlays */}
        {formData.designSettings.theme === 'אנרגטית' && (
          <>
            {formData.designSettings.topText && (
              <div style={{
                position: 'absolute',
                top: '11.2%',
                left: '54%',
                transform: 'translate(-50%, -50%)',
                color: '#ffffff',
                fontSize: '19px',
                fontWeight: '700',
                textAlign: 'center',
                zIndex: 3,
                fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
                width: '80%',
                lineHeight: '1.2'
              }}>
                {formData.designSettings.topText}
              </div>
            )}
            {formData.designSettings.bottomText && (
              <div style={{
                position: 'absolute',
                top: '57%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                color: '#FF066C',
                fontSize: '22px',
                fontWeight: '700',
                textAlign: 'center',
                zIndex: 3,
                fontFamily: formData.designSettings.font || 'Rubik, sans-serif',
                width: '80%',
                lineHeight: '1.2'
              }}>
                {formData.designSettings.bottomText}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

