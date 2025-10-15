/**
 * Event Appearance Tab
 * 
 * This component handles the appearance customization tab for events,
 * allowing users to modify design settings like theme, colors, fonts,
 * and logo. It supports both view and edit modes, and handles file
 * uploads for event logos. All state management is handled by parent
 * components via props.
 */

import React from 'react';
import { styles } from '../styles';
import { EventData, EventFormData, fontOptions } from '../types';

interface AppearanceTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  logoPreview: string;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleLogoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  backgroundPreview?: string;
  backgroundInputRef?: React.RefObject<HTMLInputElement>;
  handleBackgroundChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCancel?: () => void;
  isSaving?: boolean;
  logoSize?: number;
  setLogoSize?: (size: number) => void;
}

const fieldWrapperStyle: React.CSSProperties = {
  marginBottom: '20px',
  direction: 'rtl'
};

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: '16px',
  fontWeight: '700',
  color: '#333333',
  textAlign: 'right',
  marginBottom: '10px',
  display: 'block'
};

const fieldContainerStyle: React.CSSProperties = {
  backgroundColor: 'white',
  border: '1px solid #d9d9d9',
  borderRadius: '10px',
  padding: '12px 20px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  direction: 'rtl',
  gap: '12px'
};

const inputFieldStyle: React.CSSProperties = {
  flex: 1,
  border: 'none',
  fontSize: '16px',
  fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  textAlign: 'right',
  direction: 'rtl',
  backgroundColor: 'transparent',
  outline: 'none',
  color: '#333333'
};

const panelStyle: React.CSSProperties = {
  backgroundColor: 'white',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
  padding: '16px',
  width: '420px'
};

const containerWithButtonsStyle: React.CSSProperties = {
  display: 'flex',
  gap: '200px',
  alignItems: 'flex-start',
  justifyContent: 'flex-start',
  direction: 'rtl',
  width: '100%'
};

const buttonGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '20px',
  alignItems: 'center',
  justifyContent: 'flex-start',
  height: '100%',
  paddingTop: '0'
};

const actionButtonsStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'row',
  gap: '15px',
  alignItems: 'center',
  justifyContent: 'center'
};

const mockupContainerStyle: React.CSSProperties = {
  position: 'relative',
  width: '280px',
  height: '600px',
  backgroundColor: '#0a0a0a',
  borderRadius: '32px',
  padding: '12px',
  boxShadow: '0 25px 70px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.1)',
  border: '2px solid #1a1a1a'
};

const mockupScreenStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  backgroundColor: 'transparent',
  borderRadius: '24px',
  overflow: 'hidden',
  position: 'relative'
};

const mockupCameraStyle: React.CSSProperties = {
  position: 'absolute',
  top: '8px',
  left: '50%',
  transform: 'translateX(-50%)',
  width: '12px',
  height: '12px',
  backgroundColor: '#0a0a0a',
  borderRadius: '50%',
  zIndex: 10,
  border: '1px solid #333'
};

const AppearanceTab: React.FC<AppearanceTabProps> = ({
  event,
  isEditing,
  formData,
  logoPreview,
  fileInputRef,
  handleInputChange,
  handleLogoChange,
  backgroundPreview,
  backgroundInputRef,
  handleBackgroundChange,
  onCancel,
  isSaving,
  logoSize: propLogoSize,
  setLogoSize: propSetLogoSize
}) => {
  const [backgroundFileName, setBackgroundFileName] = React.useState('');
  const [logoFileName, setLogoFileName] = React.useState('');
  const [internalLogoSize, setInternalLogoSize] = React.useState(100);
  
  // Use prop values if provided, otherwise use internal state
  const logoSize = propLogoSize !== undefined ? propLogoSize : internalLogoSize;
  const setLogoSize = propSetLogoSize || setInternalLogoSize;

  // Track file selection changes
  React.useEffect(() => {
    const bgInput = backgroundInputRef?.current;
    if (bgInput && bgInput.files && bgInput.files.length > 0) {
      setBackgroundFileName(bgInput.files[0].name);
    } else if (!backgroundPreview && !formData.designSettings.bgImgUrl) {
      setBackgroundFileName('');
    }
  }, [backgroundPreview, formData.designSettings.bgImgUrl, backgroundInputRef]);

  React.useEffect(() => {
    const logoInput = fileInputRef?.current;
    if (logoInput && logoInput.files && logoInput.files.length > 0) {
      setLogoFileName(logoInput.files[0].name);
    } else if (!logoPreview && !formData.designSettings.logoUrl) {
      setLogoFileName('');
    }
  }, [logoPreview, formData.designSettings.logoUrl, fileInputRef]);

  // Initialize logo size from saved data
  React.useEffect(() => {
    if (formData.designSettings.logoSize && !propLogoSize) {
      setInternalLogoSize(formData.designSettings.logoSize);
    }
  }, [formData.designSettings.logoSize, propLogoSize]);

  // Get theme preview image based on selected theme
  const getThemePreviewImage = () => {
    switch (formData.designSettings.theme) {
      case 'אנרגטית':
        return '/assets/theme_energetic.svg';
      case 'קלאסית':
        return '/assets/theme_classic.svg';
      case 'אלגנטית':
        return '/assets/theme_elegant.svg';
      default:
        return '/assets/theme_energetic.svg';
    }
  };

  // Check if background image should cover entire screen
  const isFullCoverTheme = () => {
    const theme = formData.designSettings.theme;
    return theme === 'אנרגטית' || theme === 'קלאסית';
  };

  // Get the background image URL (either preview or saved)
  const getBackgroundImageUrl = () => {
    return backgroundPreview || formData.designSettings.bgImgUrl || '';
  };

  // Always render editing UI (appearance is always editable)
  return (
    <div style={containerWithButtonsStyle}>
      <div style={panelStyle} data-panel="appearance-settings">
        {/* תבנית */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>תבנית</label>
          <div style={fieldContainerStyle}>
            <select
              id="theme"
              name="designSettings.theme"
              value={formData.designSettings.theme}
              onChange={handleInputChange}
              style={inputFieldStyle}
              required
            >
              {['קלאסית','אלגנטית','אנרגטית'].map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>

        {/* טקסט עליון */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>טקסט עליון</label>
          <div style={fieldContainerStyle}>
            <input
              type="text"
              id="topText"
              name="designSettings.topText"
              value={formData.designSettings.topText || ''}
              onChange={handleInputChange}
              style={inputFieldStyle}
              placeholder="ברוכים הבאים..."
            />
          </div>
        </div>

        {/* טקסט תחתון */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>טקסט תחתון</label>
          <div style={fieldContainerStyle}>
            <input
              type="text"
              id="bottomText"
              name="designSettings.bottomText"
              value={formData.designSettings.bottomText || ''}
              onChange={handleInputChange}
              style={inputFieldStyle}
              placeholder="תודה שהצטרפתם..."
            />
          </div>
        </div>

        {/* תמונת רקע */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>תמונת רקע</label>
          <input
            type="file"
            id="background"
            name="background"
            ref={backgroundInputRef}
            onChange={(e) => {
              handleBackgroundChange?.(e);
              if (e.target.files && e.target.files.length > 0) {
                setBackgroundFileName(e.target.files[0].name);
              }
            }}
            accept="image/*"
            style={{ display: 'none' }}
          />
          <div style={fieldContainerStyle}>
            <input
              type="text"
              readOnly
              value={backgroundFileName || ''}
              placeholder="בחר תמונת רקע..."
              style={{ ...inputFieldStyle, cursor: 'pointer' }}
              onClick={() => backgroundInputRef?.current?.click()}
            />
            {/* Clickable photo icon aligned to the left (place after input in RTL flex) */}
            <svg
              onClick={() => backgroundInputRef?.current?.click()}
              style={{ width: '20px', height: '20px', color: '#666', cursor: 'pointer', flexShrink: 0 }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h3l2-3h8l2 3h3a2 2 0 012 2v9a2 2 0 01-2 2H3a2 2 0 01-2-2V9a2 2 0 012-2zm9 3a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          </div>
          <div style={{ color: '#d32f2f', fontSize: '12px', marginTop: '6px', textAlign: 'right' }}>*מומלץ לבחור תמונה לאורך</div>
        </div>

        {/* פונט */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>פונט</label>
          <div style={fieldContainerStyle}>
            <select
              id="font"
              name="designSettings.font"
              value={formData.designSettings.font}
              onChange={handleInputChange}
              style={inputFieldStyle}
            >
              {fontOptions.map(font => (
                <option key={font.value} value={font.value}>{font.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* לוגו חברה */}
        <div style={fieldWrapperStyle}>
          <label style={{ ...labelStyle, color: formData.designSettings.theme !== 'אלגנטית' ? '#999' : '#333333' }}>
            לוגו חברה {formData.designSettings.theme !== 'אלגנטית' && '(זמין רק בתבנית אלגנטית)'}
          </label>
          <input
            type="file"
            id="logo"
            name="logo"
            ref={fileInputRef}
            onChange={(e) => {
              handleLogoChange(e);
              if (e.target.files && e.target.files.length > 0) {
                setLogoFileName(e.target.files[0].name);
              }
            }}
            accept="image/*"
            style={{ display: 'none' }}
            disabled={formData.designSettings.theme !== 'אלגנטית'}
          />
          <div style={{ 
            ...fieldContainerStyle, 
            backgroundColor: formData.designSettings.theme !== 'אלגנטית' ? '#f5f5f5' : 'white',
            opacity: formData.designSettings.theme !== 'אלגנטית' ? 0.6 : 1,
            cursor: formData.designSettings.theme !== 'אלגנטית' ? 'not-allowed' : 'default'
          }}>
            <input
              type="text"
              readOnly
              value={logoFileName || ''}
              placeholder={formData.designSettings.theme === 'אלגנטית' ? 'בחר לוגו...' : 'לא זמין'}
              style={{ 
                ...inputFieldStyle, 
                cursor: formData.designSettings.theme === 'אלגנטית' ? 'pointer' : 'not-allowed',
                color: formData.designSettings.theme !== 'אלגנטית' ? '#999' : '#333333'
              }}
              onClick={() => formData.designSettings.theme === 'אלגנטית' && fileInputRef.current?.click()}
            />
            {/* Clickable photo icon aligned to the left (place after input in RTL flex) */}
            <svg
              onClick={() => formData.designSettings.theme === 'אלגנטית' && fileInputRef.current?.click()}
              style={{ 
                width: '20px', 
                height: '20px', 
                color: formData.designSettings.theme !== 'אלגנטית' ? '#ccc' : '#666', 
                cursor: formData.designSettings.theme === 'אלגנטית' ? 'pointer' : 'not-allowed', 
                flexShrink: 0 
              }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h3l2-3h8l2 3h3a2 2 0 012 2v9a2 2 0 01-2 2H3a2 2 0 01-2-2V9a2 2 0 012-2zm9 3a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          </div>
          
          {/* Size slider - only visible for elegant theme when logo is selected */}
          {formData.designSettings.theme === 'אלגנטית' && (logoPreview || formData.designSettings.logoUrl) && (
            <div style={{ marginTop: '12px', direction: 'rtl' }}>
              <label style={{ fontSize: '14px', color: '#666', marginBottom: '8px', display: 'block' }}>
                גודל לוגו: {logoSize}px
              </label>
              <input
                type="range"
                min="50"
                max="200"
                value={logoSize}
                onChange={(e) => setLogoSize(Number(e.target.value))}
                style={{ 
                  width: '100%', 
                  accentColor: '#FF066C',
                  cursor: 'pointer'
                }}
              />
            </div>
          )}
        </div>

        
      </div>
      <div style={buttonGroupStyle}>
        {/* Mobile Mockup Preview - Redmi Note 11 Pro Style */}
        <div style={mockupContainerStyle}>
          <div style={mockupCameraStyle} />
          <div style={mockupScreenStyle}>
            {/* Always render uploaded background image under the theme so it shows through transparent parts */}
            {getBackgroundImageUrl() && (
              <img
                src={getBackgroundImageUrl()}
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
            {/* Theme layer on top with transparent areas to let background show through */}
            <img
              src={getThemePreviewImage()}
              alt="Theme preview"
              style={{ 
                position: 'relative',
                width: '100%', 
                height: '100%', 
                objectFit: 'cover',
                display: 'block',
                zIndex: 2
              }}
            />
            {/* Text overlays */}
            {formData.designSettings.theme === 'קלאסית' && (
              <>
                {formData.designSettings.topText && (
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
                    top: '52%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    color: '#FF066C',
                    fontSize: '25px',
                    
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
            {formData.designSettings.theme === 'אלגנטית' && (
              <>
                {/* Logo on top purple rectangle */}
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

        <div style={actionButtonsStyle}>
          <button
            type="submit"
            style={{
              ...styles.saveButton,
              opacity: isSaving ? 0.7 : 1
            }}
            disabled={isSaving}
          >
            {isSaving ? 'שומר... ' : 'שמור שינויים'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={styles.cancelButton}
            disabled={isSaving}
          >
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
};

export default AppearanceTab; 