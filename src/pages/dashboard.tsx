import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Assuming you have an auth hook
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layouts/AppLayout'; // 1. Import AppLayout
import { db } from '@/lib/firebaseConfig';
import { 
  collection, 
  query, 
  where, 
  getDocs,
  orderBy,
  limit
} from 'firebase/firestore';

// Type definitions
interface Event {
  id: string;
  name: string;
  date: string;
  type: string;
  location: string;
  liveFeedUrl?: string;
  createdAt: any;
}

interface Post {
  id: string;
  content: string;
  guestName: string;
  eventId: string;
  status: string;
  createdAt: any;
}

// Dashboard statistics interface
interface DashboardStats {
  totalEvents: number;
  totalPosts: number;
  pendingPosts: number;
  upcomingEvents: number;
  recentPosts: Post[];
}

const Dashboard: NextPage = () => {
  const { user, loading } = useAuth(); // Use your auth hook
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats>({
    totalEvents: 0,
    totalPosts: 0,
    pendingPosts: 0,
    upcomingEvents: 0,
    recentPosts: []
  });
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect to login if not authenticated and not loading
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  // Fetch events and stats
  useEffect(() => {
    if (!user || loading) return;

    const fetchDashboardData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch user's events
        const eventsQuery = query(
          collection(db, 'events'),
          where('userId', '==', user.uid),
          orderBy('date', 'desc')
        );
        const eventsSnapshot = await getDocs(eventsQuery);
        
        const eventsData: Event[] = [];
        eventsSnapshot.forEach((doc) => {
          const data = doc.data();
          eventsData.push({
            id: doc.id,
            name: data.name,
            date: data.date,
            type: data.type,
            location: data.location,
            liveFeedUrl: data.liveFeedUrl,
            createdAt: data.createdAt
          });
        });
        setEvents(eventsData);
        
        // Calculate upcoming events (events with dates in the future)
        const today = new Date();
        const upcomingEventsCount = eventsData.filter(event => 
          new Date(event.date) >= today
        ).length;
        
        // Fetch all posts for the user's events
        let allPosts: Post[] = [];
        let pendingPostsCount = 0;
        
        for (const event of eventsData) {
          const postsQuery = query(
            collection(db, 'posts'),
            where('eventId', '==', event.id),
            orderBy('createdAt', 'desc')
          );
          const postsSnapshot = await getDocs(postsQuery);
          
          const eventPosts: Post[] = [];
          postsSnapshot.forEach((doc) => {
            const data = doc.data();
            const post = {
              id: doc.id,
              content: data.content,
              guestName: data.guestName,
              eventId: data.eventId,
              status: data.status || 'approved',
              createdAt: data.createdAt
            };
            
            eventPosts.push(post);
            if (post.status === 'pending') {
              pendingPostsCount++;
            }
          });
          
          allPosts = [...allPosts, ...eventPosts];
        }
        
        // Get most recent posts
        const recentPosts = allPosts
          .sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
            return dateB.getTime() - dateA.getTime();
          })
          .slice(0, 5);
        
        // Update stats
        setStats({
          totalEvents: eventsData.length,
          totalPosts: allPosts.length,
          pendingPosts: pendingPostsCount,
          upcomingEvents: upcomingEventsCount,
          recentPosts
        });
        
      } catch (err: any) {
        console.error("Error fetching dashboard data:", err);
        setError("Failed to load dashboard data");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardData();
  }, [user, loading]);

  // Format date for display
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch {
      return 'Invalid date';
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      // For Firestore timestamps
      if (timestamp.toDate) {
        return new Date(timestamp.toDate()).toLocaleString();
      }
      
      // For regular timestamps
      return new Date(timestamp).toLocaleString();
    } catch (e) {
      return 'Invalid date';
    }
  };

  // Optional: Show loading state or null while checking auth
  if (loading || !user) {
    return <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />;
  }

  // Render dashboard content only if authenticated
  return (
    <AppLayout> {/* 2. Wrap the page content */}
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <h1>Dashboard</h1>
        <p>Welcome, {user.email}!</p>
        
        {error && (
          <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
            {error}
          </div>
        )}
        
        {isLoading ? (
          <div>Loading your dashboard data...</div>
        ) : (
          <div>
            {/* Stats Cards */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', 
              gap: '20px',
              marginBottom: '30px'
            }}>
              <div style={{ 
                backgroundColor: '#e3f2fd', 
                padding: '20px', 
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 10px 0' }}>Total Events</h3>
                <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{stats.totalEvents}</p>
              </div>
              
              <div style={{ 
                backgroundColor: '#e8f5e9', 
                padding: '20px', 
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 10px 0' }}>Total Posts</h3>
                <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{stats.totalPosts}</p>
              </div>
              
              <div style={{ 
                backgroundColor: '#fff8e1', 
                padding: '20px', 
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 10px 0' }}>Pending Posts</h3>
                <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{stats.pendingPosts}</p>
              </div>
              
              <div style={{ 
                backgroundColor: '#f3e5f5', 
                padding: '20px', 
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ margin: '0 0 10px 0' }}>Upcoming Events</h3>
                <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{stats.upcomingEvents}</p>
              </div>
            </div>
            
            {/* Recent Events */}
            <h2>Your Events</h2>
            {events.length === 0 ? (
              <p>You don't have any events yet. Create your first event!</p>
            ) : (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
                gap: '20px',
                marginBottom: '30px'
              }}>
                {events.slice(0, 3).map(event => (
                  <div key={event.id} style={{ 
                    border: '1px solid #ddd', 
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    <div style={{ 
                      padding: '15px', 
                      borderBottom: '1px solid #eee',
                      backgroundColor: '#f9f9f9'
                    }}>
                      <h3 style={{ margin: '0 0 5px 0' }}>{event.name}</h3>
                      <p style={{ margin: '0', color: '#666' }}>{event.type} • {formatDate(event.date)}</p>
                    </div>
                    <div style={{ padding: '15px' }}>
                      <p><strong>Location:</strong> {event.location}</p>
                      {event.liveFeedUrl && (
                        <p><strong>Live Feed:</strong> {event.liveFeedUrl}</p>
                      )}
                      <button 
                        style={{ 
                          backgroundColor: '#4CAF50',
                          color: 'white',
                          border: 'none',
                          padding: '8px 12px',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                        onClick={() => router.push(`/events/${event.id}`)}
                      >
                        View Event
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {/* Recent Posts */}
            <h2>Recent Posts</h2>
            {stats.recentPosts.length === 0 ? (
              <p>No posts have been made on your events yet.</p>
            ) : (
              <div style={{ 
                border: '1px solid #ddd', 
                borderRadius: '8px',
                overflow: 'hidden',
                marginBottom: '30px'
              }}>
                {stats.recentPosts.map(post => {
                  const event = events.find(e => e.id === post.eventId);
                  
                  return (
                    <div key={post.id} style={{ 
                      padding: '15px', 
                      borderBottom: '1px solid #eee',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start'
                    }}>
                      <div>
                        <p style={{ margin: '0 0 5px 0' }}>
                          <strong>{post.guestName}</strong> {' '}
                          <span style={{ 
                            backgroundColor: post.status === 'approved' ? '#e8f5e9' : 
                                          post.status === 'pending' ? '#fff8e1' : '#ffebee',
                            color: post.status === 'approved' ? '#2e7d32' : 
                                  post.status === 'pending' ? '#f57f17' : '#c62828',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontSize: '12px'
                          }}>
                            {post.status}
                          </span>
                        </p>
                        <p style={{ margin: '0 0 5px 0' }}>{post.content}</p>
                        <p style={{ margin: '0', fontSize: '12px', color: '#666' }}>
                          {event ? `On event: ${event.name}` : 'Unknown event'} • {formatTimestamp(post.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {events.length > 0 && (
              <div style={{ textAlign: 'center' }}>
                <button 
                  style={{ 
                    backgroundColor: '#2196F3',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '16px'
                  }}
                  onClick={() => router.push('/events')}
                >
                  View All Events
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Dashboard; 