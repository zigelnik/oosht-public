import React from 'react';
import styles from './onboarding.module.css';

interface EventTypeProps {
  onSelect: (type: string) => void;
}

const EventType: React.FC<EventTypeProps> = ({ onSelect }) => {
  const eventTypes = [
    'Wedding',
    'Bar / Bat Mitzva',
    'Company Party',
    'Birthday',
    'Newborn Shower',
    'Other'
  ];

  return (
    <div>
      <h1 className={styles.title}>What Are We Celebrating?</h1>
      
      <div className={styles.eventTypeGrid}>
        {eventTypes.map((type) => (
          <button
            key={type}
            className={styles.eventTypeButton}
            onClick={() => onSelect(type)}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  );
};

export default EventType; 