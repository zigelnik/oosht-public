import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './onboarding.module.css';

interface WelcomeProps {
  userName: string;
  onContinue: () => void;
  hideSwitch?: boolean;
}

const Welcome: React.FC<WelcomeProps> = ({ userName, onContinue, hideSwitch = false }) => {
  return (
    <div>
      <div className={styles.welcomeCard}>
        <div className={styles.welcomeTitle}>היי <b>{userName}</b></div>
        <div className={styles.welcomeSubtitle}>בוא ניצור בשבילך אלבום לייב!</div>
        
        <button 
          className={styles.welcomeButton} 
          onClick={onContinue}
        >
          מתחילים!
        </button>
      </div>
      
      {!hideSwitch && (
        <div className={styles.switchAccountContainer}>
          <Link href="/signup" className={styles.switchAccountLink}>
            Not {userName}? <b>Switch account</b>
          </Link>
        </div>
      )}
    </div>
  );
};

export default Welcome; 