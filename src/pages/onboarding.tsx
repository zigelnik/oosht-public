import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import Image from 'next/image';
import Welcome from '@/components/onboarding/Welcome';
import EventType from '@/components/onboarding/EventType';
import EventName from '@/components/onboarding/EventName';
import Background from '@/components/onboarding/Background';
import Completed from '@/components/onboarding/Completed';
import styles from '@/components/onboarding/onboarding.module.css';
import Link from 'next/link';

// Import the background SVG directly to ensure it's available
import bgHiSvg from '../../public/assets/bg_hi.svg';

const Onboarding = () => {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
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
  const [nextStep, setNextStep] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Get pending user data from localStorage
    if (typeof window !== 'undefined') {
      const pendingName = localStorage.getItem('pendingUserName') || '';
      const pendingEmail = localStorage.getItem('pendingUserEmail') || '';
      setPendingUserData({
        name: pendingName,
        email: pendingEmail,
      });
    }
  }, []);

  useEffect(() => {
    // Skip onboarding if user already has events or documents
    const checkExistingUser = async () => {
      if (!user) return;
      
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
        } else {
          // Check if user has a document, if yes, they've already completed onboarding
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);
          
          if (userDocSnap.exists()) {
            // User has a document but no events, redirect to dashboard
            router.push('/dashboard');
          }
        }
      } catch (err) {
        console.error('Error checking existing events:', err);
      } finally {
        setCheckingUser(false);
      }
    };

    // Redirect if user is not logged in
    if (!loading) {
      if (!user) {
        router.push('/login');
      } else {
        checkExistingUser();
      }
    }
  }, [user, loading, router]);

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

  const changeStep = (newStep: number) => {
    setAnimatingOut(true);
    setNextStep(newStep);
    
    // Wait for animation to complete before changing step
    setTimeout(() => {
      setStep(newStep);
      setAnimatingOut(false);
    }, 300); // Match transition duration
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
    if (!user) return;
    
    setIsCreating(true);
    try {
      // First, create the user document if it doesn't exist
      const userDocRef = doc(db, 'users', user.uid);
      
      // Get the name from pendingUserData or fallback to user displayName
      const userName = pendingUserData.name || user.displayName || '';
      const userEmail = pendingUserData.email || user.email || '';
      
      // Create the user document
      await setDoc(userDocRef, {
        name: userName,
        email: userEmail,
        role: 'eventManager',
        createdAt: serverTimestamp(),
      });
      
      // Now create the event document
      const eventRef = doc(collection(db, 'events'));
      await setDoc(eventRef, {
        name: eventData.name,
        type: eventData.type,
        backgroundUrl: eventData.backgroundUrl || '',
        userId: user.uid,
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
      
      // Clear localStorage data
      localStorage.removeItem('pendingUserName');
      localStorage.removeItem('pendingUserEmail');
      
      changeStep(5);
    } catch (error) {
      console.error('Error creating user and event:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleGoToDashboard = () => {
    router.push('/dashboard');
  };

  if (loading || checkingUser) {
    return <div className={styles.loadingContainer}>Loading...</div>;
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  const displayName = pendingUserData.name || user.displayName || '';

  return (
    <div className={styles.onboardingContainer} data-step={step} data-mobile={isMobile ? "true" : "false"}>
      <div className={styles.logoContainer}>
        <Image 
          src="/assets/oosht_logo.svg"
          alt="Oosht Logo"
          width={208}
          height={79}
          priority
          className={styles.logoImage}
        />
      </div>
      
      <div className={styles.contentCard}>
        <div className={`${styles.stepContainer} ${step === 1 && !animatingOut ? styles.stepActive : ''}`}>
          <Welcome 
            userName={displayName} 
            onContinue={() => changeStep(2)} 
            hideSwitch={true}
          />
        </div>
        
        <div className={`${styles.stepContainer} ${step === 2 && !animatingOut ? styles.stepActive : ''}`}>
          <EventType onSelect={handleEventTypeSelect} />
        </div>
        
        <div className={`${styles.stepContainer} ${step === 3 && !animatingOut ? styles.stepActive : ''}`}>
          <EventName onSubmit={handleEventNameSet} />
        </div>
        
        <div className={`${styles.stepContainer} ${step === 4 && !animatingOut ? styles.stepActive : ''}`}>
          <Background 
            onUpload={handleBackgroundSet}
            onSkip={skipBackground}
          />
        </div>
        
        <div className={`${styles.stepContainer} ${step === 5 && !animatingOut ? styles.stepActive : ''}`}>
          <Completed onContinue={handleGoToDashboard} />
        </div>
      </div>
      
      {step === 1 && (
        <div className={styles.switchAccountContainer}>
          <Link href="/signup" className={styles.switchAccountLink}>
            <span>לא {displayName}? </span>
            <b style={{color: "#FF066C"}}>החליפו חשבון</b>
          </Link>
        </div>
      )}
    </div>
  );
};

export default Onboarding; 