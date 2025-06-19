import { useState } from 'react';
import styles from './GuestOnboarding.module.css';

interface GuestOnboardingProps {
  eventName: string;
  onComplete: (name: string) => void;
  eventStyles: any;
  combinedStyles: any;
}

const GuestOnboarding = ({ eventName, onComplete, eventStyles, combinedStyles }: GuestOnboardingProps) => {
  const [step, setStep] = useState(1);
  const [guestName, setGuestName] = useState('');
  const [nameError, setNameError] = useState('');

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNameError('');
    
    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setNameError('Please enter your name');
      return;
    }
    
    if (trimmedName.length < 2) {
      setNameError('Name must be at least 2 characters');
      return;
    }
    
    if (trimmedName.length > 50) {
      setNameError('Name must be less than 50 characters');
      return;
    }
    
    onComplete(trimmedName);
  };

  const nextStep = () => {
    setStep(2);
  };

  if (step === 1) {
    return (
      <div className={styles.onboardingContainer}>
        <div className={styles.onboardingCard}>
          <div className={styles.welcome}>
            <h1 className={styles.title}>Welcome to</h1>
            <h2 className={styles.eventName} style={{ color: eventStyles?.primaryColor }}>{eventName}</h2>
            <p className={styles.subtitle}>Live Feed Experience</p>
          </div>
          
          <div className={styles.features}>
            <div className={styles.feature}>
              <div className={styles.featureIcon}>📸</div>
              <div className={styles.featureText}>
                <h3>Share Photos</h3>
                <p>Upload and share your favorite moments from the event</p>
              </div>
            </div>
            
            <div className={styles.feature}>
              <div className={styles.featureIcon}>💬</div>
              <div className={styles.featureText}>
                <h3>Send Messages</h3>
                <p>Connect with other guests and share your thoughts</p>
              </div>
            </div>
            
            <div className={styles.feature}>
              <div className={styles.featureIcon}>⚡</div>
              <div className={styles.featureText}>
                <h3>Real-time Updates</h3>
                <p>See posts from other guests as they happen</p>
              </div>
            </div>
          </div>
          
          <button 
            className={styles.continueButton}
            style={{ backgroundColor: eventStyles?.primaryColor }}
            onClick={nextStep}
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.onboardingContainer}>
      <div className={styles.onboardingCard}>
        <div className={styles.nameSetup}>
          <h2 className={styles.setupTitle}>Let's get you set up!</h2>
          <p className={styles.setupSubtitle}>
            Tell us your name so other guests can see who's sharing the memories
          </p>
          
          <form onSubmit={handleNameSubmit} className={styles.nameForm}>
            <div className={styles.inputGroup}>
              <label htmlFor="guestName" className={styles.label}>Your Name</label>
              <input
                id="guestName"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name..."
                className={styles.nameInput}
                maxLength={50}
                required
              />
              {nameError && <p className={styles.error}>{nameError}</p>}
            </div>
            
            <button 
              type="submit"
              className={styles.joinButton}
              style={{ backgroundColor: eventStyles?.primaryColor }}
            >
              Join the Live Feed
            </button>
          </form>
          
          <p className={styles.privacy}>
            Your name will only be visible to other guests participating in this event.
          </p>
        </div>
      </div>
    </div>
  );
};

export default GuestOnboarding; 