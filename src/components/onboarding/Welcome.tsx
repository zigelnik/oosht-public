import React from 'react';
import Link from 'next/link';
import styles from './onboarding.module.css';

interface WelcomeProps {
  userName: string;
  onContinue: () => void;
}

const Welcome: React.FC<WelcomeProps> = ({ userName, onContinue }) => {
  return (
    <div>
      <h1 className={styles.title}>Hi {userName}</h1>
      <p className={styles.subtitle}>Let's Create your live digital album</p>
      
      <button 
        className={styles.button} 
        onClick={onContinue}
      >
        Let's Start!
      </button>
      
      <div className={styles.switchAccountContainer}>
        <Link href="/signup" className={styles.switchAccountLink}>
          Not {userName}? <b>Switch account</b>
        </Link>
      </div>
    </div>
  );
};

export default Welcome; 