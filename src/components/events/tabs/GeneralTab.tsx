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

const GeneralTab: React.FC<GeneralTabProps> = ({
  event,
  isEditing,
  formData,
  handleInputChange
}) => {
  if (isEditing) {
    return (
      <div>
        <div style={styles.formGroup}>
          <label htmlFor="name">Event Name</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            style={styles.input}
            required
          />
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="date">Event Date</label>
          <input
            type="date"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleInputChange}
            style={styles.input}
            required
          />
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="type">Event Type</label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleInputChange}
            style={styles.input}
            required
          >
            {eventTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        
        <div style={styles.formGroup}>
          <label htmlFor="location">Event Location</label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleInputChange}
            style={styles.input}
            required
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '15px' }}>
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Event Name:</div>
          <div>{event?.name}</div>
        </div>
        
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Date:</div>
          <div>{event?.date && new Date(event.date).toLocaleDateString()}</div>
        </div>
        
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Type:</div>
          <div>{event?.type}</div>
        </div>
        
        <div style={styles.propertyRow}>
          <div style={styles.propertyLabel}>Location:</div>
          <div>{event?.location}</div>
        </div>
      </div>
    </div>
  );
};

export default GeneralTab; 