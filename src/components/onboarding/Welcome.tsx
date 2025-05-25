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
    <div className={styles.welcomeContainer}>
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
        <div className={styles.welcomeSwitchAccountContainer}>
          <div className={styles.welcomeSwitchAccount}>
            <Link href="/signup" className={styles.welcomeSwitchLink}>
              <span>לא {userName}? </span>
              <b style={{color: "#FF066C"}}>החליפו חשבון</b>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Welcome; 