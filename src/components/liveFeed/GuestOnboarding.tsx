import { useState } from 'react';
import styles from './GuestOnboarding.module.css';

interface GuestOnboardingProps {
  eventName: string;
  onComplete: (name: string) => void;
  eventStyles: any;
  combinedStyles: any;
  backgroundImage?: string;
}

const GuestOnboarding = ({ eventName, onComplete, eventStyles, combinedStyles, backgroundImage }: GuestOnboardingProps) => {
  const [step, setStep] = useState(1);
  const [guestName, setGuestName] = useState('');
  const [nameError, setNameError] = useState('');

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNameError('');
    
    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setNameError('אנא הכניסו שם');
      return;
    }
    
    if (trimmedName.length < 2) {
      setNameError('השם חייב להכיל לפחות 2 תווים');
      return;
    }
    
    if (trimmedName.length > 50) {
      setNameError('השם חייב להיות פחות מ-50 תווים');
      return;
    }
    
    setStep(3); // Move to explanation step
  };

  const handleFinalSubmit = () => {
    onComplete(guestName);
  };

  const nextStep = () => {
    setStep(2);
  };

  // Step 1: Simple Welcome
  if (step === 1) {
    return (
      <div className={styles.onboardingContainer} style={backgroundImage ? {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : {}}>
        <div className={styles.backgroundBlur}></div>
        <div className={styles.welcomeCard}>
          <div className={styles.simpleWelcome}>
            <h1 className={styles.welcomeTitle}>ברוכים הבאים לחתונה של</h1>
            <h2 className={styles.eventName}>
              {eventName}
            </h2>
          </div>
          
          <button 
            className={styles.enterButton}
            onClick={nextStep}
          >
            כניסה ללייב צ'אט
          </button>
          
          <p className={styles.bottomText}>
            הצטרפו ללייב צ'אט לחוויה ראשונה מסוגה!
          </p>
        </div>
        <div className={styles.logoContainer}>
          <img src="/assets/oosht_logo.svg" alt="Oosht" className={styles.logo} />
        </div>
      </div>
    );
  }

  // Step 2: Name Input
  if (step === 2) {
    return (
      <div className={styles.onboardingContainer} style={backgroundImage ? {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : {}}>
        <div className={styles.backgroundBlur}></div>
        <div className={styles.nameCard}>
          <form onSubmit={handleNameSubmit} className={styles.nameForm}>
            <div className={styles.inputGroup}>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="שם או כינוי"
                className={styles.nameInput}
                maxLength={50}
                required
                dir="rtl"
              />
              {nameError && <p className={styles.error}>{nameError}</p>}
            </div>
            
            <button 
              type="submit"
              className={styles.startButton}
              style={{ backgroundColor: eventStyles?.primaryColor || '#6750a4' }}
            >
              בואו נתחיל
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Step 3: Features Explanation
  if (step === 3) {
    return (
      <div className={styles.onboardingContainer} style={backgroundImage ? {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : {}}>
        <div className={styles.backgroundBlur}></div>
        <div className={styles.explanationCard}>
          <div className={styles.appHeader}>
            <h1 className={styles.appTitle}>
              ברוכים הבאים ל-
              <span className={styles.appName} style={{ color: eventStyles?.primaryColor || '#e91e63' }}>
                Oosht!
              </span>
            </h1>
            <p className={styles.appSubtitle}>
              פלטפורמת אלבום דיגיטלי ולייב צ'אט הראשונה מסוגה
            </p>
          </div>

          <div className={styles.featuresGrid}>
            <div className={styles.featureHighlight}>
              🎉 אורחים יקרים, ברוכים הבאים!
            </div>
            
            <div className={styles.featuresList}>
              <div className={styles.featureItem}>
                <span className={styles.featureEmoji}>📸</span>
                <span>האירוע הזה הוא לא רק חוויה - הוא גם יכניס תיעודים חיותיים במידה</span>
              </div>
              
              <div className={styles.featureItem}>
                <span className={styles.featureEmoji}>💬</span>
                <span>הצטרפו לליב צ'אט היילי שלנו שתמר ברכות ממקורבים בתוכנות ברמות וכמויות מגן על הטקסים באירוע בליילי!</span>
              </div>
            </div>

            <div className={styles.instructionsBox}>
              <h3>להנחיותיכם:</h3>
              <p>מ 5 עד 10 דקות לטליפה תצירת רגשני מסיחותי, מושמט, ברגש רלחותי ברק שבח! הלוו מציע שלטכתם באווירת</p>
            </div>
          </div>

          <button 
            className={styles.enterChatButton}
            style={{ backgroundColor: eventStyles?.primaryColor || '#e91e63' }}
            onClick={handleFinalSubmit}
          >
            כניסה לצ'אט
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default GuestOnboarding; 