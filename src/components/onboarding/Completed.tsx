import React from 'react';
import styles from './onboarding.module.css';

interface CompletedProps {
  onContinue: () => void;
}

const Completed: React.FC<CompletedProps> = ({ onContinue }) => {
  return (
    <div className={styles.completedContainer}>
      <h1 className={styles.completedTitle}>הכל מוכן!</h1>
      <p className={styles.completedSubtitle}>
        תהליך ההרשמה הושלם בהצלחה, אתה מוכן להתחיל
      </p>
      
      <button 
        className={styles.completedButton} 
        onClick={onContinue}
      >
        לדשבורד שלי
      </button>
    </div>
  );
};

export default Completed; 