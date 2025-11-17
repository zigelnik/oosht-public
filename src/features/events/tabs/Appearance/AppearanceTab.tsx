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
import { styles } from '../../styles';
import { EventData, EventFormData, fontOptions } from '../../types';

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
  videoInputRef?: React.RefObject<HTMLInputElement>;
  videoPreview?: string | null;
  isUploadingVideo?: boolean;
  handleVideoChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload?: () => void;
  handleVideoDelete?: () => void;
  clearVideoPreview?: () => void;
  handleVideoToggle?: (enabled: boolean) => void;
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
  setLogoSize: propSetLogoSize,
  videoInputRef,
  videoPreview,
  isUploadingVideo,
  handleVideoChange,
  handleVideoUpload,
  handleVideoDelete,
  clearVideoPreview,
  handleVideoToggle
}) => {
  const [backgroundFileName, setBackgroundFileName] = React.useState('');
  const [logoFileName, setLogoFileName] = React.useState('');
  const [internalLogoSize, setInternalLogoSize] = React.useState(100);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  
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
        return '/assets/themes/theme_energetic.svg';
      case 'קלאסית':
        return '/assets/themes/theme_classic.svg';
      case 'אלגנטית':
        return '/assets/themes/theme_elegant.svg';
      default:
        return '/assets/themes/theme_classic.svg';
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
              {['קלאסית'].map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>

        {/* טקסט עליון - Hidden for now */}
        {/* <div style={fieldWrapperStyle}>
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
        </div> */}

        {/* טקסט תחתון - Hidden for now */}
        {/* <div style={fieldWrapperStyle}>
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
        </div> */}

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

        {/* פונט - Hidden for now */}
        {/* <div style={fieldWrapperStyle}>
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
        </div> */}

        {/* לוגו חברה - Hidden for now */}
        {/* <div style={fieldWrapperStyle}>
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
        </div> */}

        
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
            {/* Text overlays - Always show preview (only classic theme is available) */}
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

        {/* Separator */}
        <div style={{
          width: '100%',
          height: '1px',
          backgroundColor: '#e0e0e0',
          margin: '30px 0'
        }} />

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

        {/* Separator */}
        <div style={{
          width: '100%',
          height: '1px',
          backgroundColor: '#e0e0e0',
          margin: '30px 0'
        }} />

        {/* Presentation Video Section - Below buttons */}
        <div style={{
          marginTop: '40px',
          padding: '20px',
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
          direction: 'rtl',
          width: '420px'
        }}>
          <label style={labelStyle}>סרטון מצגת</label>
          
          {/* Hidden file input - always rendered so it can be triggered */}
          <input
            type="file"
            id="presentationVideo"
            name="presentationVideo"
            ref={videoInputRef}
            onChange={handleVideoChange}
            accept="video/mp4"
            style={{ display: 'none' }}
          />
          
          {/* Video Upload */}
          {!formData.presentationVideoUrl && !videoPreview && (
            <div style={fieldWrapperStyle}>
              <div style={fieldContainerStyle}>
                <button
                  type="button"
                  onClick={() => videoInputRef?.current?.click()}
                  disabled={isUploadingVideo}
                  style={{
                    ...inputFieldStyle,
                    cursor: isUploadingVideo ? 'not-allowed' : 'pointer',
                    backgroundColor: isUploadingVideo ? '#f5f5f5' : 'transparent',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px dashed #d9d9d9'
                  }}
                >
                  {isUploadingVideo ? 'מעלה...' : 'בחר קובץ MP4'}
                </button>
              </div>
              <div style={{ color: '#666', fontSize: '12px', marginTop: '6px', textAlign: 'right' }}>
                מקסימום 200MB, רק קבצי MP4
              </div>
            </div>
          )}

          {/* Video Preview with Upload Button */}
          {videoPreview && (
            <div style={fieldWrapperStyle}>
              {formData.presentationVideoUrl && (
                <div style={{
                  backgroundColor: '#fff3cd',
                  border: '1px solid #ffc107',
                  borderRadius: '6px',
                  padding: '12px',
                  marginBottom: '12px',
                  textAlign: 'right',
                  direction: 'rtl'
                }}>
                  <strong style={{ color: '#856404' }}>⚠️ החלפת סרטון:</strong>
                  <p style={{ 
                    color: '#856404', 
                    fontSize: '14px', 
                    margin: '4px 0 0 0',
                    lineHeight: '1.4'
                  }}>
                    העלאת הסרטון החדש תחליף את הסרטון הקיים
                  </p>
                </div>
              )}
              <div style={{
                position: 'relative',
                width: '100%',
                maxWidth: '400px',
                marginBottom: '12px'
              }}>
                <video
                  src={videoPreview}
                  controls
                  style={{
                    width: '100%',
                    borderRadius: '8px',
                    maxHeight: '300px'
                  }}
                />
              </div>
              <div style={{
                display: 'flex',
                gap: '10px',
                justifyContent: 'flex-end',
                flexWrap: 'wrap'
              }}>
                <button
                  type="button"
                  onClick={() => {
                    clearVideoPreview?.();
                    // Reset file input so user can select the same file again if needed
                    if (videoInputRef?.current) {
                      videoInputRef.current.value = '';
                    }
                  }}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#f5f5f5',
                    color: '#333',
                    border: '1px solid #d9d9d9',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                  disabled={isUploadingVideo}
                >
                  ביטול
                </button>
                <button
                  type="button"
                  onClick={handleVideoUpload}
                  disabled={isUploadingVideo}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: isUploadingVideo ? '#ccc' : '#4CAF50',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: isUploadingVideo ? 'not-allowed' : 'pointer',
                    fontSize: '14px',
                    fontWeight: '600',
                    minWidth: '120px'
                  }}
                >
                  {isUploadingVideo ? 'מעלה...' : (formData.presentationVideoUrl ? '✓ החלף סרטון' : '✓ העלה סרטון')}
                </button>
              </div>
              {isUploadingVideo && (
                <div style={{
                  fontSize: '12px',
                  color: '#4CAF50',
                  marginTop: '8px',
                  textAlign: 'right',
                  fontWeight: '600'
                }}>
                  מעלה את הסרטון ל-R2...
                </div>
              )}
            </div>
          )}

          {/* Video Preview - Already Uploaded */}
          {formData.presentationVideoUrl && !videoPreview && (
            <div style={fieldWrapperStyle}>
              <div style={{
                position: 'relative',
                width: '100%',
                maxWidth: '400px',
                marginBottom: '12px'
              }}>
                <video
                  src={formData.presentationVideoUrl}
                  controls
                  style={{
                    width: '100%',
                    borderRadius: '8px',
                    maxHeight: '300px'
                  }}
                />
              </div>
              
              {/* Delete Confirmation Dialog */}
              {showDeleteConfirm && (
                <div style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 1000
                }}>
                  <div style={{
                    backgroundColor: 'white',
                    padding: '30px',
                    borderRadius: '12px',
                    maxWidth: '400px',
                    direction: 'rtl',
                    textAlign: 'center',
                    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
                  }}>
                    <h3 style={{
                      fontSize: '20px',
                      fontWeight: '700',
                      color: '#333',
                      marginBottom: '15px'
                    }}>
                      מחיקת סרטון מצגת
                    </h3>
                    <p style={{
                      fontSize: '16px',
                      color: '#666',
                      marginBottom: '25px',
                      lineHeight: '1.5'
                    }}>
                      האם אתה בטוח שברצונך למחוק את הסרטון?<br />
                      פעולה זו אינה ניתנת לביטול.
                    </p>
                    <div style={{
                      display: 'flex',
                      gap: '12px',
                      justifyContent: 'center'
                    }}>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        style={{
                          padding: '10px 24px',
                          backgroundColor: '#f5f5f5',
                          color: '#333',
                          border: '1px solid #d9d9d9',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: '600',
                          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                        }}
                      >
                        ביטול
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          handleVideoDelete?.();
                        }}
                        style={{
                          padding: '10px 24px',
                          backgroundColor: '#f44336',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '15px',
                          fontWeight: '600',
                          fontFamily: 'var(--font-assistant), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                        }}
                      >
                        מחק
                      </button>
                    </div>
                  </div>
                </div>
              )}
              
              <div style={{
                display: 'flex',
                gap: '10px',
                justifyContent: 'flex-end'
              }}>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#f44336',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                >
                  מחק
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef?.current?.click()}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#666',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '600'
                  }}
                >
                  החלף
                </button>
              </div>
            </div>
          )}

          {/* Toggle Switch - Show when video exists (saved or preview) */}
          {(formData.presentationVideoUrl || videoPreview) && (
            <div style={fieldWrapperStyle}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                backgroundColor: formData.presentationVideoEnabled ? '#e8f5e9' : '#f5f5f5',
                border: formData.presentationVideoEnabled ? '2px solid #4CAF50' : '1px solid #d9d9d9',
                borderRadius: '10px',
                transition: 'all 0.3s ease'
              }}>
                <label style={{
                  ...labelStyle,
                  marginBottom: 0,
                  cursor: 'pointer',
                  flex: 1,
                  color: formData.presentationVideoEnabled ? '#2e7d32' : '#333333',
                  fontWeight: formData.presentationVideoEnabled ? '700' : '600'
                }}>
                  {formData.presentationVideoEnabled ? '✓ מצגת פעילה' : 'הפעל מצגת וידאו'}
                </label>
                <div style={{
                  position: 'relative',
                  width: '50px',
                  height: '28px',
                  backgroundColor: formData.presentationVideoEnabled ? '#4CAF50' : '#ccc',
                  borderRadius: '14px',
                  cursor: 'pointer',
                  transition: 'background-color 0.3s ease',
                  flexShrink: 0
                }}
                onClick={() => handleVideoToggle?.(!formData.presentationVideoEnabled)}
                >
                  <div style={{
                    position: 'absolute',
                    top: '2px',
                    left: formData.presentationVideoEnabled ? '24px' : '2px',
                    width: '24px',
                    height: '24px',
                    backgroundColor: 'white',
                    borderRadius: '50%',
                    transition: 'left 0.3s ease',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }} />
                </div>
              </div>
              <div style={{
                fontSize: '12px',
                color: '#666',
                marginTop: '8px',
                textAlign: 'right',
                direction: 'rtl'
              }}>
                {formData.presentationVideoEnabled 
                  ? 'הסרטון יוצג במסך האירוע במקום הקרוסלה וההודעות' 
                  : 'כאשר מופעל, הסרטון יוצג במסך האירוע במקום הקרוסלה וההודעות'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppearanceTab; 