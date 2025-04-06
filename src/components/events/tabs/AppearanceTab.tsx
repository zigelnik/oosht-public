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
import { EventData, EventFormData, themeOptions, fontOptions } from '../types';

interface AppearanceTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  logoPreview: string;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  handleLogoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const AppearanceTab: React.FC<AppearanceTabProps> = ({
  event,
  isEditing,
  formData,
  logoPreview,
  fileInputRef,
  handleInputChange,
  handleLogoChange
}) => {
  if (isEditing) {
    return (
      <div>
        <div style={styles.formGroup}>
          <label htmlFor="theme">Theme</label>
          <select
            id="theme"
            name="designSettings.theme"
            value={formData.designSettings.theme}
            onChange={handleInputChange}
            style={styles.input}
          >
            {themeOptions.map(theme => (
              <option key={theme} value={theme}>{theme}</option>
            ))}
          </select>
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="primaryColor">Primary Color</label>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <input
              type="color"
              id="primaryColor"
              name="designSettings.primaryColor"
              value={formData.designSettings.primaryColor}
              onChange={handleInputChange}
              style={{ marginRight: '10px', width: '50px', height: '40px' }}
            />
            <input
              type="text"
              value={formData.designSettings.primaryColor}
              name="designSettings.primaryColor"
              onChange={handleInputChange}
              style={{ ...styles.input, flex: 1 }}
            />
          </div>
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="secondaryColor">Secondary Color</label>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <input
              type="color"
              id="secondaryColor"
              name="designSettings.secondaryColor"
              value={formData.designSettings.secondaryColor}
              onChange={handleInputChange}
              style={{ marginRight: '10px', width: '50px', height: '40px' }}
            />
            <input
              type="text"
              value={formData.designSettings.secondaryColor}
              name="designSettings.secondaryColor"
              onChange={handleInputChange}
              style={{ ...styles.input, flex: 1 }}
            />
          </div>
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="font">Font</label>
          <select
            id="font"
            name="designSettings.font"
            value={formData.designSettings.font}
            onChange={handleInputChange}
            style={styles.input}
          >
            {fontOptions.map(font => (
              <option key={font} value={font}>{font.split(',')[0]}</option>
            ))}
          </select>
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="logo">Event Logo</label>
          <input
            type="file"
            id="logo"
            name="logo"
            ref={fileInputRef}
            onChange={handleLogoChange}
            accept="image/*"
            style={{ display: 'none' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {(logoPreview || formData.designSettings.logoUrl) && (
              <div style={{ marginBottom: '10px', maxWidth: '200px' }}>
                <img 
                  src={logoPreview || formData.designSettings.logoUrl} 
                  alt="Logo preview" 
                  style={{ width: '100%' }} 
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{ ...styles.editButton, padding: '8px 16px' }}
            >
              {formData.designSettings.logoUrl ? 'Change Logo' : 'Upload Logo'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '15px' }}>
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Theme:</div>
          <div>{event?.designSettings?.theme || 'Default'}</div>
        </div>
        
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Colors:</div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div 
              style={{ 
                width: '24px', 
                height: '24px', 
                backgroundColor: event?.designSettings?.primaryColor || '#4CAF50',
                borderRadius: '4px',
                marginRight: '10px'
              }} 
            />
            <div 
              style={{ 
                width: '24px', 
                height: '24px', 
                backgroundColor: event?.designSettings?.secondaryColor || '#2196F3',
                borderRadius: '4px'
              }} 
            />
          </div>
        </div>
        
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Font:</div>
          <div>{event?.designSettings?.font?.split(',')[0] || 'Arial'}</div>
        </div>
        
        {event?.designSettings?.logoUrl && (
          <div>
            <div style={styles.propertyLabel}>Logo:</div>
            <div style={{ maxWidth: '200px' }}>
              <img 
                src={event.designSettings.logoUrl} 
                alt="Event logo" 
                style={{ width: '100%', borderRadius: '4px' }} 
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppearanceTab; 