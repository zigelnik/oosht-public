import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import styles from '@/styles/Dashboard.module.css'; // Import the CSS module
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCog, faBoxOpen, faImages, faCalendarAlt } from '@fortawesome/free-solid-svg-icons';

// Type definitions
interface Event {
  id: string;
  name: string;
  date: string;
  time?: string; // Add time property
  type: string;
  location: string;
  liveFeedUrl?: string;
  imageUrl?: string; // Add image URL
  specialNotes?: string; // Add special notes
  createdAt: any;
}

const Dashboard: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [upcomingEvent, setUpcomingEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || loading) return;

    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const eventsQuery = query(
          collection(db, 'events'),
          where('userId', '==', user.uid),
          orderBy('date', 'asc') // Fetch events in ascending order of date
        );
        const eventsSnapshot = await getDocs(eventsQuery);
        
        const eventsData: Event[] = [];
        eventsSnapshot.forEach((doc) => {
          const data = doc.data();
          eventsData.push({
            id: doc.id,
            name: data.name,
            date: data.date,
            time: data.time,
            type: data.type,
            location: data.location,
            liveFeedUrl: data.liveFeedUrl,
            imageUrl: data.imageUrl,
            specialNotes: data.specialNotes,
            createdAt: data.createdAt
          });
        });

        const today = new Date();
        today.setHours(0, 0, 0, 0); // Compare dates only
        const nextEvent = eventsData.find(event => new Date(event.date) >= today);
        setUpcomingEvent(nextEvent || null);
        
      } catch (err: any) {
        console.error("Error fetching dashboard data:", err);
        setError("Failed to load dashboard data");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardData();
  }, [user, loading]);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return 'Invalid date';
    }
  };

  if (loading || !user) {
    return <div className={styles.container} />;
  }

  return (
    <AppLayout>
      <div className={styles.container}>
        {error && (
          <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
            {error}
          </div>
        )}
        
        <div className={styles.welcomeBox}>
          <div className={styles.welcomeText}>
            <h1>שלום {user.displayName || user.email}</h1>
            <p>בואו נריץ את האירוע כמו שצריך - מכאן תוכלו להגדיר, לעצב ולשלוט באירוע שלכם.</p>
          </div>
          {/* You can add an illustration here if you have one */}
          {/* <div className={styles.welcomeIllustration}></div> */}
        </div>
        
        <div className={styles.navButtons}>
          <Link href="/settings" passHref>
            <button className={`${styles.navButton} ${styles.settings}`}>
              <FontAwesomeIcon icon={faCog} />
              <span>הגדרות</span>
            </button>
          </Link>
          <Link href="/packages" passHref>
            <button className={`${styles.navButton} ${styles.packages}`}>
              <FontAwesomeIcon icon={faBoxOpen} />
              <span>חבילות</span>
            </button>
          </Link>
          <Link href="/albums" passHref>
            <button className={`${styles.navButton} ${styles.gallery}`}>
              <FontAwesomeIcon icon={faImages} />
              <span>אלבומים</span>
            </button>
          </Link>
          <Link href="/events" passHref>
            <button className={`${styles.navButton} ${styles.events}`}>
              <FontAwesomeIcon icon={faCalendarAlt} />
              <span>אירועים</span>
            </button>
          </Link>
        </div>

        {isLoading ? (
          <div>טוען נתונים...</div>
        ) : (
          <div className={styles.mainContent}>
            <div className={styles.chatBox}>
              <h2>כניסה ללייב צ'אט</h2>
              <p>בואו לראות מה האורחים שלכם כותבים ממש עכשיו בלייב</p>
              <button 
                className={styles.chatButton}
                onClick={() => upcomingEvent?.liveFeedUrl && router.push(upcomingEvent.liveFeedUrl)}
                disabled={!upcomingEvent?.liveFeedUrl}
              >
                לייב צ'אט
              </button>
            </div>
            
            <div className={styles.upcomingEventBox}>
              <h2 className={styles.upcomingEventHeader}>האירוע הקרוב</h2>
              {upcomingEvent ? (
                <div className={styles.eventDetails}>
                  <div className={styles.eventInfo}>
                    <h3>{upcomingEvent.name}</h3>
                    <p><strong>תאריך:</strong> {formatDate(upcomingEvent.date)}</p>
                    {upcomingEvent.time && <p><strong>שעה:</strong> {upcomingEvent.time}</p>}
                    <p><strong>מיקום:</strong> {upcomingEvent.location}</p>
                  </div>
                  {upcomingEvent.specialNotes && (
                    <div className={styles.specialNotes}>
                      <h4>הערות מיוחדות</h4>
                      <p>{upcomingEvent.specialNotes}</p>
                    </div>
                  )}
                  {upcomingEvent.imageUrl && (
                    <div className={styles.eventPhoto}>
                      <img src={upcomingEvent.imageUrl} alt={upcomingEvent.name} />
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.noEvents}>
                  <p>לא נמצאו אירועים קרובים.</p>
                  <Link href="/events/create" passHref><button className={`${styles.navButton}`} style={{backgroundColor: '#2196F3', marginTop: '15px', color: 'white'}}>צרו אירוע חדש</button></Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Dashboard; 