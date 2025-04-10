import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { CreateEventButton } from '@/components/events'; // Import the CreateEventButton component
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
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
          createdAt: data.createdAt
        });
      });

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

  // Card styles
  const cardContainerStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '20px',
    marginTop: '2rem',
  };

  const cardStyle: React.CSSProperties = {
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    padding: '20px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    backgroundColor: 'white',
    cursor: 'pointer',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  };

  const cardHoverStyle: React.CSSProperties = {
    transform: 'translateY(-5px)',
    boxShadow: '0 5px 10px rgba(0,0,0,0.15)',
  };

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <AppLayout>
      <div>
        <h1>Events</h1>
        <p>Manage your events here.</p>
        
        <div style={{ marginTop: '1.5rem' }}>
          <CreateEventButton onEventCreated={fetchUserEvents} />
        </div>
        
        {isLoading ? (
          <div style={{ marginTop: '2rem', textAlign: 'center' }}>
            Loading your events...
          </div>
        ) : error ? (
          <div style={{ marginTop: '2rem', color: 'red' }}>
            {error}
          </div>
        ) : events.length === 0 ? (
          <div style={{ marginTop: '2rem', textAlign: 'center' }}>
            <p>You haven't created any events yet.</p>
            <p>Click the button above to create your first event!</p>
          </div>
        ) : (
          <div style={cardContainerStyle}>
            {events.map(event => (
              <div
                key={event.id}
                style={cardStyle}
                onClick={() => handleEventClick(event.id)}
                onMouseEnter={(e) => {
                  Object.assign(e.currentTarget.style, cardHoverStyle);
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = '';
                  e.currentTarget.style.boxShadow = cardStyle.boxShadow as string;
                }}
              >
                <h3 style={{ margin: '0 0 10px 0' }}>{event.name}</h3>
                <p style={{ margin: '5px 0', color: '#666' }}>
                  <strong>Date:</strong> {new Date(event.date).toLocaleDateString()}
                </p>
                <p style={{ margin: '5px 0', color: '#666' }}>
                  <strong>Type:</strong> {event.type}
                </p>
                <p style={{ margin: '5px 0', color: '#666' }}>
                  <strong>Location:</strong> {event.location}
                </p>
                <div style={{ 
                  marginTop: '15px', 
                  fontSize: '14px',
                  color: '#4CAF50',
                  textAlign: 'right'
                }}>
                  Click to manage →
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
    // </AuthenticatedLayout>
  );
};

export default EventsPage; 