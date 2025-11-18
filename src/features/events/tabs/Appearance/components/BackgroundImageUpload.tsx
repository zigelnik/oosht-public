/**
 * Background Image Upload Component
 */

import React from 'react';
import { fieldWrapperStyle, labelStyle, fieldContainerStyle, inputFieldStyle } from '../styles';

interface BackgroundImageUploadProps {
  backgroundInputRef?: React.RefObject<HTMLInputElement>;
  backgroundFileName: string;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFileNameChange: (fileName: string) => void;
}

export const BackgroundImageUpload: React.FC<BackgroundImageUploadProps> = ({
  backgroundInputRef,
  backgroundFileName,
  onFileChange,
  onFileNameChange
}) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFileChange(e);
    if (e.target.files && e.target.files.length > 0) {
      onFileNameChange(e.target.files[0].name);
    }
  };

  return (
    <div style={fieldWrapperStyle}>
      <label style={labelStyle}>תמונת רקע</label>
      <input
        type="file"
        id="background"
        name="background"
        ref={backgroundInputRef}
        onChange={handleFileChange}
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
      <div style={{ color: '#d32f2f', fontSize: '12px', marginTop: '6px', textAlign: 'right' }}>
        *מומלץ לבחור תמונה לאורך
      </div>
    </div>
  );
};

