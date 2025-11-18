/**
 * Theme Selector Component
 */

import React from 'react';
import { fieldWrapperStyle, labelStyle, fieldContainerStyle, inputFieldStyle } from '../styles';

interface ThemeSelectorProps {
  theme: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ theme, onChange }) => {
  return (
    <div style={fieldWrapperStyle}>
      <label style={labelStyle}>תבנית</label>
      <div style={fieldContainerStyle}>
        <select
          id="theme"
          name="designSettings.theme"
          value={theme}
          onChange={onChange}
          style={inputFieldStyle}
          required
        >
          {['קלאסית'].map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
    </div>
  );
};

