/**
 * Name Setup Form component for collecting guest names in the live feed.
 * Allows users to enter their name before participating in the event chat,
 * with input validation and styled input fields.
 */
import React from 'react';
import { NameSetupFormProps } from '../../../types';

const NameSetupForm = ({ 
  tempName, 
  handleTempNameChange,
  handleNameKeyPress,
  commitName,
  combinedStyles 
}: NameSetupFormProps) => {
  return (
    <div style={{...combinedStyles.formStyle, marginBottom: '20px'}}>
      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="guestName" style={{ display: 'block', marginBottom: '5px' }}>Your Name:</label>
        <input
          type="text"
          id="guestName"
          value={tempName}
          onChange={handleTempNameChange}
          onKeyPress={handleNameKeyPress}
          style={combinedStyles.inputStyle}
          placeholder="Enter your name"
          autoComplete="off"
        />
      </div>
      <button 
        type="button" 
        onClick={commitName}
        disabled={!tempName.trim()}
        style={{
          ...combinedStyles.buttonStyle,
          marginTop: '10px',
          opacity: !tempName.trim() ? 0.7 : 1
        }}
      >
        Set Name
      </button>
    </div>
  );
};

export default NameSetupForm;

