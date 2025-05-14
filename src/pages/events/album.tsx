import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import AppLayout from '@/components/layouts/AppLayout';
import Link from 'next/link';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';

// Components
import AlbumCreationWizard from '@/components/albums/AlbumCreationWizard';

// Types
interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  userId: string;
  createdAt: any;
}

const AlbumGenerationPage = () => {
  const router = useRouter();
  const { user, loading } = useAuth();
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

  // Auth check
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div>Loading...</div>;
  }

  return (
    <AppLayout>
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1>Album Generation</h1>
          <Link href="/events">
            <button style={{ 
              padding: '8px 16px',
              background: '#f0f0f0',
              border: '1px solid #ddd',
              borderRadius: '4px',
              cursor: 'pointer'
            }}>
              Back to Events
            </button>
          </Link>
        </div>
        
        {error && (
          <div style={{ 
            padding: '12px', 
            backgroundColor: '#ffebee', 
            color: '#c62828', 
            borderRadius: '4px', 
            marginBottom: '20px' 
          }}>
            {error}
          </div>
        )}

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            Loading your events...
          </div>
        ) : (
          <AlbumCreationWizard events={events} />
        )}
      </div>
    </AppLayout>
  );
};

export default AlbumGenerationPage; 