import React, { useEffect, useState } from 'react';
import styles from './onboarding.module.css';

interface EventTypeProps {
  onSelect: (type: string) => void;
}
 
const EventType: React.FC<EventTypeProps> = ({ onSelect }) => {
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    // Check if device is mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    // Initial check
    checkMobile();
    
    // Add event listener for resize
    window.addEventListener('resize', checkMobile);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  const eventTypes = [
    { id: 'wedding', label: 'חתונה' },
    { id: 'barmitzvah', label: 'בר מצווה' },
    { id: 'batmitzvah', label: 'בת מצווה' },
    { id: 'company', label: 'ערב חברה' },
    { id: 'birthday', label: 'יום הולדת' },
    { id: 'brit', label: 'ברית' },
    { id: 'other', label: 'אירוע אחר' }
  ];

  return (
    <div className={styles.eventTypeContainer}>
      <h1 className={styles.eventTypeTitle}>מה חוגגים?</h1>
      
      <div className={styles.eventTypeGridWrapper}>
        <div className={styles.eventTypeGrid} data-mobile={isMobile ? "true" : "false"}>
          {eventTypes.map((type) => (
            <button
              key={type.id}
              className={styles.eventTypeButton}
              onClick={() => onSelect(type.id)}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EventType; 