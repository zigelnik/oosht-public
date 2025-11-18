/**
 * Moderation Toggles Component
 */

import React from 'react';
import { sectionStyle, toggleContainerStyle, toggleStyle, toggleInputStyle, toggleSliderStyle, sliderBeforeStyle } from '../styles';

interface ModerationTogglesProps {
  imageModerationEnabled: boolean;
  profanityFilterEnabled: boolean;
  vendorModerationEnabled: boolean;
  galleryUploadDisabled: boolean;
  imageCommentsDisabled: boolean;
  onToggleImageModeration: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleProfanityFilter: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleVendorModeration: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleGalleryUploadDisabled: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onToggleImageCommentsDisabled: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const ModerationToggles: React.FC<ModerationTogglesProps> = ({
  imageModerationEnabled,
  profanityFilterEnabled,
  vendorModerationEnabled,
  galleryUploadDisabled,
  imageCommentsDisabled,
  onToggleImageModeration,
  onToggleProfanityFilter,
  onToggleVendorModeration,
  onToggleGalleryUploadDisabled,
  onToggleImageCommentsDisabled
}) => {
  const ToggleSwitch: React.FC<{
    id: string;
    checked: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    title: string;
    description: string | React.ReactNode;
  }> = ({ id, checked, onChange, title, description }) => (
    <div style={sectionStyle}>
      <div style={toggleContainerStyle}>
        <div style={toggleStyle}>
          <input
            type="checkbox"
            style={toggleInputStyle}
            checked={checked}
            onChange={onChange}
            id={id}
          />
          <label
            htmlFor={id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              cursor: 'pointer'
            }}
          >
            <span style={toggleSliderStyle(checked)}>
              <span style={sliderBeforeStyle(checked)}></span>
            </span>
          </label>
        </div>
        <div onClick={() => document.getElementById(id)?.click()} style={{ cursor: 'pointer', textAlign: 'right', flex: 1, fontFamily: 'Assistant, sans-serif' }}>
          <strong style={{ fontFamily: 'Assistant, sans-serif' }}>{title}</strong>
          <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#666', fontFamily: 'Assistant, sans-serif' }}>
            {description}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <ToggleSwitch
        id="imageModerationToggle"
        checked={imageModerationEnabled}
        onChange={onToggleImageModeration}
        title="הפעל אישור העלאת תמונות"
        description="לחיצה על כפתור זה תאפשר לאשר תמונות ידנית לפני שהם עולות לממשק"
      />
      <ToggleSwitch
        id="profanityFilterToggle"
        checked={profanityFilterEnabled}
        onChange={onToggleProfanityFilter}
        title="הפעל סינון תוכן גס"
        description="סינון אוטומטי של הודעות המכילות שפה גסה או תוכן לא הולם"
      />
      <ToggleSwitch
        id="vendorModerationToggle"
        checked={vendorModerationEnabled}
        onChange={onToggleVendorModeration}
        title="הפעל אישור העלאת תמונות מספקים"
        description={
          vendorModerationEnabled
            ? 'תמונות מספקים יופיעו כפוסטים ממתינים לאישור עם תצוגה מקדימה'
            : 'תמונות מספקים יעלו ישירות לאירוע ללא צורך באישור'
        }
      />
      <ToggleSwitch
        id="galleryUploadDisabledToggle"
        checked={galleryUploadDisabled}
        onChange={onToggleGalleryUploadDisabled}
        title="הגבל העלאת תמונות מגלריה"
        description={
          galleryUploadDisabled
            ? 'אורחים יוכלו להעלות תמונות רק באמצעות מצלמה (לא מגלריה)'
            : 'אורחים יוכלו להעלות תמונות גם מגלריה וגם באמצעות מצלמה'
        }
      />
      <ToggleSwitch
        id="imageCommentsDisabledToggle"
        checked={imageCommentsDisabled}
        onChange={onToggleImageCommentsDisabled}
        title="השבת תגובות על תמונות"
        description={
          imageCommentsDisabled
            ? 'אורחים לא יוכלו להגיב על תמונות'
            : 'אורחים יוכלו להגיב על תמונות'
        }
      />
    </>
  );
};

