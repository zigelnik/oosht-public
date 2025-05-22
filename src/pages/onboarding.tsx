import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { doc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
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

  useEffect(() => {
    // Skip onboarding if user already has events
    const checkExistingEvents = async () => {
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
        checkExistingEvents();
      }
    }
  }, [user, loading, router]);

  const handleEventTypeSelect = (type: string) => {
    setEventData((prev) => ({ ...prev, type }));
    setStep(3);
  };

  const handleEventNameSet = (name: string) => {
    setEventData((prev) => ({ ...prev, name }));
    setStep(4);
  };

  const handleBackgroundSet = (backgroundUrl: string) => {
    setEventData((prev) => ({ ...prev, backgroundUrl }));
    createEvent();
  };

  const skipBackground = () => {
    createEvent();
  };

  const createEvent = async () => {
    if (!user) return;
    
    setIsCreating(true);
    try {
      // Create a new event document in Firestore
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
      
      setStep(5);
    } catch (error) {
      console.error('Error creating event:', error);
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

  return (
    <div className={styles.onboardingContainer} data-step={step}>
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
        {step === 1 && (
          <Welcome 
            userName={profile?.name || user?.displayName} 
            onContinue={() => setStep(2)} 
            hideSwitch={true}
          />
        )}
        
        {step === 2 && (
          <EventType onSelect={handleEventTypeSelect} />
        )}
        
        {step === 3 && (
          <EventName onSubmit={handleEventNameSet} />
        )}
        
        {step === 4 && (
          <Background 
            onUpload={handleBackgroundSet}
            onSkip={skipBackground}
          />
        )}
        
        {step === 5 && (
          <Completed onContinue={handleGoToDashboard} />
        )}
      </div>
      
      {step === 1 && (
        <div className={styles.switchAccountContainer}>
          <Link href="/signup" className={styles.switchAccountLink}>
            <span>לא {profile?.name || user?.displayName}? </span>
            <b style={{color: "#FF066C"}}>החליפו חשבון</b>
          </Link>
        </div>
      )}
    </div>
  );
};

export default Onboarding; 