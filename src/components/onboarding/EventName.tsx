import React, { useState } from 'react';
import styles from './onboarding.module.css';

interface EventNameProps {
  onSubmit: (name: string) => void;
}

const EventName: React.FC<EventNameProps> = ({ onSubmit }) => {
  const [eventName, setEventName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (eventName.trim()) {
      onSubmit(eventName.trim());
    }
  };

  return (
    <div className={styles.eventNameContainer}>
      <h1 className={styles.eventNameTitle}>איך תרצה שנקרא לאירוע שלך?</h1>
      <p className={styles.eventNameSubtitle}>תמיד אפשר לחזור לשנות את זה בהגדרות</p>
      
      <form onSubmit={handleSubmit} className={styles.eventNameForm}>
        <input
          type="text"
          className={styles.eventNameInput}
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          placeholder="שם האירוע"
          required
          dir="rtl"
        />
        
        <button 
          type="submit" 
          className={styles.eventNameButton}
          disabled={!eventName.trim()}
        >
          ממשיכים
        </button>
      </form>
    </div>
  );
};

export default EventName; 