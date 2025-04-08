import React from 'react';
import styles from './onboarding.module.css';

interface CompletedProps {
  onContinue: () => void;
}

const Completed: React.FC<CompletedProps> = ({ onContinue }) => {
  return (
    <div>
      <h1 className={styles.title}>Everything Is Set Up!</h1>
      
      <button 
        className={styles.button} 
        onClick={onContinue}
      >
        Meet Your Dashboard
      </button>
    </div>
  );
};

export default Completed; 