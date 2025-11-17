import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import styles from './onboarding.module.css';

interface WelcomeProps {
  userName: string;
  onContinue: () => void;
  hideSwitch?: boolean;
}

const Welcome: React.FC<WelcomeProps> = ({ userName, onContinue, hideSwitch = false }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Trigger the animation after component mounts
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`${styles.welcomeContainer} ${isVisible ? styles.welcomeVisible : ''}`}>
      <div className={styles.welcomeCard}>
        <div className={styles.welcomeTitle}>
          היי <b>{userName || 'משתמש'}</b>
        </div>
        <div className={styles.welcomeSubtitle}>
          בוא ניצור בשבילך אלבום לייב!
        </div>
        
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
              <span>לא {userName || 'המשתמש הנכון'}? </span>
              <b style={{color: "#FF066C"}}>החליפו חשבון</b>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Welcome; 