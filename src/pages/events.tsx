import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { CreateEventButton } from '@/components/events'; // Import the CreateEventButton component
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import Image from 'next/image';
import styles from '@/styles/Events.module.css';
// Import your Authenticated Layout if you have one
// import AuthenticatedLayout from '@/components/layouts/AuthenticatedLayout';

// Define Event interface for type safety
interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any; // Using any for Firestore timestamp
  designSettings?: {
    bgImgUrl?: string;
    [key: string]: any;
  };
}

const EventsPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user's events
  useEffect(() => {
    if (!loading && user) {
      fetchUserEvents();
    }
  }, [user, loading]);

  const fetchUserEvents = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Create a query against the events collection
      const eventsQuery = query(
        collection(db, 'events'),
        where('userId', '==', user?.uid),
        orderBy('createdAt', 'desc')
      );

      // Execute the query
      const querySnapshot = await getDocs(eventsQuery);
      const eventsList: Event[] = [];

      // Process each document
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        eventsList.push({
          id: doc.id,
          name: data.name,
          date: data.date,
          type: data.type,
          location: data.location,
          userId: data.userId,
          createdAt: data.createdAt,
          designSettings: data.designSettings || {}
        });
      });

      // Sort events by date (newest first)
      eventsList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setEvents(eventsList);
    } catch (err: any) {
      console.error('Error fetching events:', err);
      setError('Failed to load events. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEventClick = (eventId: string) => {
    router.push(`/events/${eventId}`);
  };

  // Auth check and redirect to login if needed
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />;
  }

  // Helper function to check if event date has passed
  // Returns true only if event date is before today (not including today)
  const isEventPast = (eventDate: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    
    const event = new Date(eventDate);
    event.setHours(0, 0, 0, 0); // Reset time to start of day
    
    return event < today; // Only true if event date is before today
  };

  // Display date as DD/MM/YYYY regardless of browser defaults
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return date.toLocaleDateString('he-IL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return '';
    }
  };

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <AppLayout>
      <div className={styles.eventsPageContainer}>
        {/* Styled Header */}
        <div className={styles.headerContainer}>
          <div className={styles.title}>
            ניהול אירועים
          </div>
          <div className={styles.svgContainer}>
            <Image 
              src="/assets/events_head.svg" 
              alt="Events Header"
              width={312}
              height={227}
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          </div>
        </div>
        
        {isLoading ? (
          <div className={styles.loadingText}>
           ...טוען אירועים
          </div>
        ) : error ? (
          <div className={styles.errorText}>
            {error}
          </div>
        ) : events.length === 0 ? (
          <div className={styles.createEventSection}>
            <CreateEventButton onEventCreated={fetchUserEvents} />
            <div className={styles.noEventsText}>
              <p>לא יצרת עדיין שום אירוע.</p>
              <p>לחץ על הכרטיס כדי ליצור אירוע חדש!</p>
            </div>
          </div>
        ) : (
          <div className={styles.cardWithCreateContainer}>
            <CreateEventButton onEventCreated={fetchUserEvents} />
            <div className={styles.eventsColumn}>
              {events.map(event => {
                const isPast = isEventPast(event.date);
                return (
                  <div
                    key={event.id}
                    className={isPast ? styles.cardPast : styles.card}
                    onClick={() => handleEventClick(event.id)}
                  >
                    <div className={styles.cardContent}>
                      <div className={isPast ? styles.eventTitlePast : styles.eventTitle}>
                        {event.name}
                      </div>
                      <div className={styles.eventDetails}>
                        <div className={isPast ? styles.detailItemPast : styles.detailItem}>
                          <strong>תאריך:</strong> {formatDate(event.date)}
                        </div>
                        <div className={isPast ? styles.detailItemPast : styles.detailItem}>
                          <strong>סוג:</strong> {event.type}
                        </div>
                        <div className={isPast ? styles.detailItemPast : styles.detailItem}>
                          <strong>מיקום:</strong> {event.location}
                        </div>
                      </div>
                      <div className={isPast ? styles.editTextPast : styles.editText}>
                        עריכת האירוע
                      </div>
                    </div>
                    <div className={styles.verticalDivider}></div>
                    <div className={styles.thumbnail}>
                      {event.designSettings?.bgImgUrl ? (
                        <img
                          src={event.designSettings.bgImgUrl}
                          alt={event.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            borderRadius: '0.41244rem'
                          }}
                        />
                      ) : (
                        <div className={isPast ? styles.thumbnailPlaceholderPast : styles.thumbnailPlaceholder}>
                          תמונה ממוזערת
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
    // </AuthenticatedLayout>
  );
};

export default EventsPage; 