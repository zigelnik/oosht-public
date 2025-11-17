import { useState } from 'react';
import styles from './GuestOnboarding.module.css';
import NameSetupForm from './NameSetupForm';

interface GuestOnboardingProps {
  eventName: string;
  eventType?: string;
  onComplete: (name: string) => void;
  eventStyles: any;
  combinedStyles: any;
  backgroundImage?: string;
  maxTextPostsPerGuest?: number;
  maxPhotoPostsPerGuest?: number;
}

const GuestOnboarding = ({ eventName, eventType, onComplete, eventStyles, combinedStyles, backgroundImage, maxTextPostsPerGuest = 5, maxPhotoPostsPerGuest = 5 }: GuestOnboardingProps) => {
  const [step, setStep] = useState(1);
  const [guestName, setGuestName] = useState('');
  const [nameError, setNameError] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);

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
    
    setImageLoaded(false); // Reset image loaded state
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
            <h1 className={styles.welcomeTitle}>ברוכים הבאים ל{eventType || 'אירוע'} של</h1>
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
          <img src="/assets/icons/logos/oosht_logo.svg" alt="Oosht" className={styles.logo} />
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
          <img 
            src="/assets/illustrations/guest/guest_explanation_mockup.svg" 
            alt="Guest interface mockup" 
            className={styles.mockupImage}
            onLoad={() => setImageLoaded(true)}
            style={{ 
              opacity: imageLoaded ? 1 : 0,
              transition: 'opacity 0.3s ease-in'
            }}
          />
          <div style={{ 
            opacity: imageLoaded ? 1 : 0,
            transition: 'opacity 0.3s ease-in'
          }}>
            <div className={styles.appHeader}>
              <h1 className={styles.appTitle}>
                ברוכים הבאים ל- <span className={styles.appName}>Oosht</span>
              </h1>
              <p className={styles.appSubtitle}>
                פלטפורמת אלבום דיגיטלי ולייב צ'אט הראשונה מסוגה
              </p>
            </div>

            <div className={styles.featuresGrid}>
              <div className={styles.featureHighlight}>
                אורחים יקרים, ברוכים הבאים! <span className={styles.featureEmoji}>🎉</span>
              </div>
              
              <div className={styles.featuresList}>
                <div    >
                  האירוע הזה הוא לא רק חוויה – 
                </div>
                <div >
                  הוא גם זיכרון דיגיטלי מתועד
                </div>
                <div >
                  בזמן אמת
                </div>
                <div>
                  הצטרפו לצ'אט הלייב שלנו:
                </div>
                <div  >
                  שתפו רגעים מצולמים
                </div>
                <div>
                  שלחו ברכות, בדיחות ורגשות
                </div>
                <div >
                  הכל מוצג על המסכים באירוע 
                </div>
                <div>
                  <strong>בלייב</strong>!
                </div>
              </div>

              <div className={styles.instructionsBox} style={{ marginTop: '12px' }}>
                <h3>לרשותכם</h3>
                <p>:</p>
                <br />
                <p>עד <strong style={{ color: '#ff066c' }}>{maxPhotoPostsPerGuest}</strong> תמונות להעלאה</p>
                <br />
                <p>עד <strong style={{ color: '#ff066c' }}>{maxTextPostsPerGuest}</strong> הודעות לשליחה</p>
                <br />
                <p>תיהנו, תשתתפו, תיצרו רגעים בלתי נשכחים!</p>
              </div>
            </div>

            <button 
              className={styles.enterChatButton}
              onClick={handleFinalSubmit}
            >
              כניסה לצ'אט
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default GuestOnboarding;

