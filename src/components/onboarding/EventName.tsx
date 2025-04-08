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
    <div>
      <h1 className={styles.title}>How Shall We call Your Event?</h1>
      <p className={styles.helperText}>You can always change the name in the settings later</p>
      
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          className={styles.inputField}
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
          placeholder="Enter event name"
          required
        />
        
        <button 
          type="submit" 
          className={styles.button}
          disabled={!eventName.trim()}
        >
          Continue
        </button>
      </form>
    </div>
  );
};

export default EventName; 