import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { CreateEventButton } from '@/components/events'; // Import the CreateEventButton component
// Import your Authenticated Layout if you have one
// import AuthenticatedLayout from '@/components/layouts/AuthenticatedLayout';

const EventsPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div>Loading...</div>; // Or a spinner component
  }

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <AppLayout>
      <div>
        <h1>Events</h1>
        <p>Manage your events here.</p>
        
        <div style={{ marginTop: '2rem' }}>
          <h2>Create New Event</h2>
          <div style={{ marginTop: '1rem' }}>
            <CreateEventButton />
          </div>
        </div>
        
        {/* Event listing will go here in the future */}
      </div>
    </AppLayout>
    // </AuthenticatedLayout>
  );
};

export default EventsPage; 