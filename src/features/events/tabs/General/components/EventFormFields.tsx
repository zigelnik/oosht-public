/**
 * Event Form Fields Component
 */

import React, { useRef } from 'react';
import { EventFormData, eventTypes } from '../../../types';
import { fieldWrapperStyle, labelStyle, fieldContainerStyle, inputFieldStyle, iconStyle } from '../styles';
import { formatDateForInput, formatDateForDisplay, getTypeLabel, openDatePicker, openTypeDropdown } from '../utils';

interface EventFormFieldsProps {
  formData: EventFormData;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

export const EventFormFields: React.FC<EventFormFieldsProps> = ({
  formData,
  handleInputChange
}) => {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const typeSelectRef = useRef<HTMLSelectElement>(null);

  return (
    <>
      <div style={fieldWrapperStyle}>
        <label style={labelStyle}>שם האירוע</label>
        <div style={fieldContainerStyle}>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            style={inputFieldStyle}
            placeholder="החתונה של עידו ודור"
            required
          />
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
      </div>

      <div style={fieldWrapperStyle}>
        <label style={labelStyle}>תאריך</label>
        <div style={fieldContainerStyle}>
          <div
            onClick={() => openDatePicker(dateInputRef)}
            style={{ ...inputFieldStyle, textAlign: 'right', cursor: 'pointer' }}
            aria-label="תאריך"
          >
            {formatDateForDisplay(formData.date)}
          </div>
          <input
            type="date"
            id="date"
            name="date"
            value={formatDateForInput(formData.date)}
            onChange={handleInputChange}
            ref={dateInputRef}
            required
            style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
          />
          <svg onClick={() => openDatePicker(dateInputRef)} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      <div style={fieldWrapperStyle}>
        <label style={labelStyle}>סוג אירוע</label>
        <div style={fieldContainerStyle}>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleInputChange}
            style={inputFieldStyle}
            ref={typeSelectRef}
            required
          >
            {eventTypes.map(type => (
              <option key={type} value={type}>{getTypeLabel(type)}</option>
            ))}
          </select>
          <svg onClick={() => openTypeDropdown(typeSelectRef)} style={{ ...iconStyle, cursor: 'pointer' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      <div style={fieldWrapperStyle}>
        <label style={labelStyle}>מיקום</label>
        <div style={fieldContainerStyle}>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleInputChange}
            style={inputFieldStyle}
            placeholder="GrayStar יהוד"
            required
          />
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
      </div>
    </>
  );
};

