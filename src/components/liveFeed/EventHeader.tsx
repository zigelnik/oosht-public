/**
 * Event Header component that displays the event title, logo, and information.
 * This component shows the event name, date, location, and type at the top
 * of the live feed page.
 */

import React from 'react';
import { EventHeaderProps } from './types';

const EventHeader = ({ event, combinedStyles }: EventHeaderProps) => {
  if (!event) return null;

  return (
    <>
      <div style={combinedStyles.headerStyle}>
        <h1 style={{ margin: 0, padding: '15px' }}>
          {event?.designSettings?.logoUrl && (
            <img 
              src={event.designSettings.logoUrl} 
              alt={`${event.name} logo`} 
              style={{ 
                maxHeight: '60px', 
                maxWidth: '200px', 
                marginRight: '15px',
                verticalAlign: 'middle'
              }} 
            />
          )}
          {event.name || 'Event Feed'}
        </h1>
      </div>
      
      <div style={combinedStyles.eventInfoStyle}>
        <div style={{ marginBottom: '5px' }}>
          <strong>Date:</strong> {new Date(event.date).toLocaleDateString()}
        </div>
        <div style={{ marginBottom: '5px' }}>
          <strong>Location:</strong> {event.location}
        </div>
        <div>
          <strong>Type:</strong> {event.type}
        </div>
      </div>
    </>
  );
};

export default EventHeader; 