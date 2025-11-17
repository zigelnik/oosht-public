import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import Welcome from '@/components/onboarding/Welcome';
import EventType from '@/components/onboarding/EventType';
import EventName from '@/components/onboarding/EventName';
import Background from '@/components/onboarding/Background';
import Completed from '@/components/onboarding/Completed';
import styles from '@/components/onboarding/onboarding.module.css';
import Link from 'next/link';
import { getPendingUserData, createAccountAfterOnboarding, hasPendingUserData, clearPendingUserData } from '@/utils/authUtils';
import { useEffect as useEffectPreload } from 'react';

// Import the background SVG directly to ensure it's available
import bgHiSvg from '../../public/assets/backgrounds/bg_hi.svg';

const Onboarding = () => {
  const router = useRouter();
  const { user, profile, loading, refreshAuth } = useAuth();
  const [step, setStep] = useState(1);
  const [eventData, setEventData] = useState({
    name: '',
    type: '',
    backgroundUrl: '',
  });
  const [isCreating, setIsCreating] = useState(false);
  const [checkingUser, setCheckingUser] = useState(true);
  const [pendingUserData, setPendingUserData] = useState({
    name: '',
    email: '',
  });
  const [animatingOut, setAnimatingOut] = useState(false);
  const [prevStep, setPrevStep] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    // Get pending user data from localStorage
    if (typeof window !== 'undefined') {
      const pendingData = getPendingUserData();
      if (pendingData) {
        setPendingUserData({
          name: pendingData.name,
          email: pendingData.email,
        });
      } else {
        // No pending data and no user - redirect to signup
        if (!loading && !user) {
          router.push('/signup');
          return;
        }
      }
      
      // Add a small delay for smooth entry animation
      setTimeout(() => {
        setIsInitializing(false);
      }, 300);
    }
  }, []);

  useEffect(() => {
    // Handle different user states
    const handleUserState = async () => {
      if (loading || isInitializing) return; // Still loading auth state or initializing
      
      // Case 1: User is authenticated
      if (user) {
        try {
          // Check if the user has any existing events
          const eventsQuery = query(
            collection(db, 'events'),
            where('userId', '==', user.uid)
          );
          
          const eventsSnapshot = await getDocs(eventsQuery);
          
          if (!eventsSnapshot.empty) {
            // User already has events, redirect to dashboard
            router.push('/dashboard');
            return;
          }
          
          // Check if user has a document, if yes, they've already completed onboarding
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);
          
          if (userDocSnap.exists()) {
            // User has a document but no events, redirect to dashboard
            router.push('/dashboard');
            return;
          }
          
          // User is authenticated but hasn't completed onboarding - continue
          
        } catch (err) {
          console.error('Error checking existing events:', err);
        }
      } 
      // Case 2: No user but has pending data - continue with onboarding
      else if (hasPendingUserData()) {
        // Continue with onboarding flow
      }
      // Case 3: No user and no pending data - redirect to signup
      else {
        router.push('/signup');
        return;
      }
      
      setCheckingUser(false);
    };

    handleUserState();
  }, [user, loading, router, isInitializing]);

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

  useEffectPreload(() => {
    // Preload all onboarding background images to avoid white flash between steps
    const imagesToPreload = [
      '/assets/backgrounds/bg_hi.svg',
      '/assets/backgrounds/bg_type.svg',
      '/assets/backgrounds/bg_eventname.svg',
      '/assets/backgrounds/bg_bgchoose.svg',
      '/assets/backgrounds/bg_completed.svg',
      '/assets/backgrounds/bg_hi_p.svg',
      '/assets/backgrounds/bg_completed_p.svg',
    ];

    imagesToPreload.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  const changeStep = (newStep: number) => {
    // Start the exit animation for current step
    setAnimatingOut(true);
    
    // Wait for fade-out animation to complete before changing step
    setTimeout(() => {
      setPrevStep(step); // Keep previous step in DOM for smoother transition
      setStep(newStep);
      
      // Use requestAnimationFrame to ensure DOM has updated before triggering fade-in
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimatingOut(false);
          // Clean up prevStep after animation completes
          setTimeout(() => {
            setPrevStep(newStep);
          }, 450);
        });
      });
    }, 350); // Slightly shorter than CSS transition for smoother feel
  };

  const handleEventTypeSelect = (type: string) => {
    setEventData((prev) => ({ ...prev, type }));
    changeStep(3);
  };

  const handleEventNameSet = (name: string) => {
    setEventData((prev) => ({ ...prev, name }));
    changeStep(4);
  };

  const handleBackgroundSet = (backgroundUrl: string) => {
    setEventData((prev) => ({ ...prev, backgroundUrl }));
    createUserAndEvent();
  };

  const skipBackground = () => {
    createUserAndEvent();
  };

  const createUserAndEvent = async () => {
    setIsCreating(true);
    setAuthError('');
    
    try {
      let currentUser = user;
      
      // If no authenticated user, create account now
      if (!currentUser) {
        const accountResult = await createAccountAfterOnboarding();
        
        if (!accountResult.success) {
          setAuthError(accountResult.error || 'Failed to create account');
          setIsCreating(false);
          return;
        }
        
        currentUser = accountResult.user;
      }
      
      if (!currentUser) {
        setAuthError('Failed to authenticate user');
        setIsCreating(false);
        return;
      }
      
      // Create or update the user document if it doesn't exist
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      
      if (!userDocSnap.exists()) {
        // Get the name from pendingUserData or fallback to user displayName
        const userName = pendingUserData.name || currentUser.displayName || '';
        const userEmail = pendingUserData.email || currentUser.email || '';
        
        // Create the user document
        await setDoc(userDocRef, {
          name: userName,
          email: userEmail,
          role: 'eventManager',
          createdAt: serverTimestamp(),
        });
        
        // Refresh auth state to reflect the new user document
        await refreshAuth();
      }
      
      // Now create the event document
      const eventRef = doc(collection(db, 'events'));
      await setDoc(eventRef, {
        name: eventData.name,
        type: eventData.type,
        backgroundUrl: eventData.backgroundUrl || '',
        userId: currentUser.uid,
        createdAt: serverTimestamp(),
        date: new Date().toISOString().split('T')[0], // Today's date as default
        location: '',
        designSettings: {
          theme: 'Default',
          primaryColor: '#4CAF50',
          secondaryColor: '#2196F3',
          font: 'Arial, sans-serif',
          logoUrl: '',
        }
      });
      
      // Clear any remaining localStorage data
      clearPendingUserData();
      
      // Use the smooth transition to step 5
      setTimeout(() => {
        changeStep(5);
      }, 100); // Small delay to ensure the creation is complete
      
    } catch (error) {
      console.error('Error creating user and event:', error);
      setAuthError('Failed to create event. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleGoToDashboard = () => {
    router.push('/dashboard');
  };

  if (loading || checkingUser || isInitializing) {
    return (
      <div className={styles.onboardingContainer} data-step={1}>
        <div className={styles.logoContainer}>
          <img 
            src="/assets/icons/logos/oosht_logo.svg"
            alt="Oosht Logo"
            width={208}
            height={79}
            className={styles.logoImage}
          />
        </div>
        <div className={styles.contentCard}>
          <div className={styles.loadingContent}>
            <div className={styles.loadingSpinner}></div>
            <p className={styles.loadingText}>מכין את החוויה שלכם...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error if there's an auth error
  if (authError) {
    return (
      <div className={styles.errorContainer}>
        <h2>שגיאה ביצירת החשבון</h2>
        <p>{authError}</p>
        <button onClick={() => router.push('/signup')}>חזור לרישום</button>
      </div>
    );
  }

  const displayName = pendingUserData.name || user?.displayName || '';

  return (
    <div className={styles.onboardingContainer} data-step={step} data-mobile={isMobile ? "true" : "false"}>
      <div className={styles.logoContainer}>
        <img 
          src="/assets/icons/logos/oosht_logo.svg"
          alt="Oosht Logo"
          width={208}
          height={79}
          className={styles.logoImage}
        />
      </div>
      
      <div className={styles.contentCard}>
        {(step === 1 || prevStep === 1) && (
          <div className={`${styles.stepContainer} ${step === 1 && !animatingOut ? styles.stepActive : ''}`}>
            <Welcome 
              userName={displayName} 
              onContinue={() => changeStep(2)} 
              hideSwitch={!user} // Hide switch account if user is not authenticated yet
            />
          </div>
        )}
        
        {(step === 2 || prevStep === 2) && (
          <div className={`${styles.stepContainer} ${step === 2 && !animatingOut ? styles.stepActive : ''}`}>
            <EventType onSelect={handleEventTypeSelect} />
          </div>
        )}
        
        {(step === 3 || prevStep === 3) && (
          <div className={`${styles.stepContainer} ${step === 3 && !animatingOut ? styles.stepActive : ''}`}>
            <EventName onSubmit={handleEventNameSet} />
          </div>
        )}
        
        {(step === 4 || prevStep === 4) && (
          <div className={`${styles.stepContainer} ${step === 4 && !animatingOut ? styles.stepActive : ''}`}>
            <Background 
              onUpload={handleBackgroundSet}
              onSkip={skipBackground}
              isCreating={isCreating}
            />
          </div>
        )}
        
        {(step === 5 || prevStep === 5) && (
          <div className={`${styles.stepContainer} ${step === 5 && !animatingOut ? styles.stepActive : ''}`}>
            <Completed onContinue={handleGoToDashboard} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Onboarding; 