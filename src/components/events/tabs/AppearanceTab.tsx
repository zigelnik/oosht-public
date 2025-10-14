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
  justifyContent: 'center',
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
  isSaving
}) => {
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

        {/* תמונת רקע */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>תמונת רקע</label>
          <div style={fieldContainerStyle}>
            <input
              type="file"
              id="background"
              name="background"
              ref={backgroundInputRef}
              onChange={handleBackgroundChange}
              accept="image/*"
              style={inputFieldStyle}
            />
          </div>
          {(backgroundPreview || formData.designSettings.backgroundImageUrl) && (
            <div style={{ marginTop: '10px', maxWidth: '340px' }}>
              <img
                src={backgroundPreview || formData.designSettings.backgroundImageUrl || ''}
                alt="Background preview"
                style={{ width: '100%', borderRadius: '6px' }}
              />
            </div>
          )}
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
                <option key={font} value={font}>{font.split(',')[0]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* לוגו חברה */}
        <div style={fieldWrapperStyle}>
          <label style={labelStyle}>לוגו חברה</label>
          <div style={fieldContainerStyle}>
            <input
              type="file"
              id="logo"
              name="logo"
              ref={fileInputRef}
              onChange={handleLogoChange}
              accept="image/*"
              style={inputFieldStyle}
            />
          </div>
          {(logoPreview || formData.designSettings.logoUrl) && (
            <div style={{ marginTop: '10px', maxWidth: '200px' }}>
              <img 
                src={logoPreview || formData.designSettings.logoUrl} 
                alt="Logo preview" 
                style={{ width: '100%' }} 
              />
            </div>
          )}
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
      </div>
      <div style={buttonGroupStyle}>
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