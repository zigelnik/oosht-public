import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import styles from './onboarding.module.css';

interface CompletedProps {
  onContinue: () => void;
}

const Completed: React.FC<CompletedProps> = ({ onContinue }) => {
  const router = useRouter();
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
  
  const handleContinue = (e: React.MouseEvent) => {
    e.preventDefault();
    
    // Apply a transition effect before navigating
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    // Delay navigation slightly to allow transition
    setTimeout(() => {
      onContinue();
    }, 300);
  };
  
  // Custom inline style for mobile
  const titleStyle = isMobile ? { fontSize: '18px', paddingTop: '20px', marginBottom: '25px' } : {};
  
  return (
    <div className={styles.completedContainer} data-mobile={isMobile}>
      <h1 
        className={styles.completedTitle} 
        data-mobile={isMobile}
        style={titleStyle}
      >
        הכל מוכן! רוצים לראות?
      </h1>
      
      <button 
        className={styles.completedButton} 
        onClick={handleContinue}
      >
        מעבר לדשבורד
      </button>
    </div>
  );
};

export default Completed; 