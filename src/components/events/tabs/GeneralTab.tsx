/**
 * General Event Details Tab
 * 
 * This component renders the general information tab for event details,
 * handling both view and edit modes. It displays/edits basic event information
 * like name, date, type, and location. The component is purely presentational
 * and receives all data and handlers as props.
 */

import React from 'react';
import { styles } from '../styles';
import { EventData, EventFormData, eventTypes } from '../types';

interface GeneralTabProps {
  event: EventData | null;
  isEditing: boolean;
  formData: EventFormData;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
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

const iconStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  color: '#666',
  flexShrink: 0
};

const panelStyle: React.CSSProperties = {
  backgroundColor: 'white',
  borderRadius: '10px',
  boxShadow: '0 2px 12px rgba(0,0,0,0.12)',
  padding: '16px',
  width: '420px',
  marginLeft: 'auto'
};

const GeneralTab: React.FC<GeneralTabProps> = ({
  event,
  isEditing,
  formData,
  handleInputChange
}) => {
  if (isEditing) {
    return (
      <div style={{ direction: 'rtl' }}>
        <div style={panelStyle}>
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
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              style={inputFieldStyle}
              required
            />
            <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              required
            >
              {eventTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        </div>
      </div>
    );
  }

  return (
    <div style={{ direction: 'rtl' }}>
      <div style={panelStyle}>
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>שם האירוע</label>
        <div style={fieldContainerStyle}>
          <div style={inputFieldStyle}>{event?.name}</div>
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
        </div>
      
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>תאריך</label>
        <div style={fieldContainerStyle}>
          <div style={inputFieldStyle}>
            {event?.date && new Date(event.date).toLocaleDateString('he-IL')}
          </div>
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        </div>
      
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>סוג אירוע</label>
        <div style={fieldContainerStyle}>
          <div style={inputFieldStyle}>{event?.type}</div>
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        </div>
      
        <div style={fieldWrapperStyle}>
        <label style={labelStyle}>מיקום</label>
        <div style={fieldContainerStyle}>
          <div style={inputFieldStyle}>{event?.location}</div>
          <svg style={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
        </div>
      </div>
    </div>
  );
};

export default GeneralTab; 