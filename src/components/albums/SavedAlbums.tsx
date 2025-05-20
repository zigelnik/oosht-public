import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';

interface Album {
  id: string;
  title: string;
  eventName: string;
  createdAt: any;
  designSettings: {
    cover: string;
    layout: string;
    font: string;
    color: string;
    coverTexture: string;
    coverBorder: string;
    coverShadow: string;
    coverImageUrl?: string | null;
  };
  pages: Array<any>;
  eventId: string;
}

const SavedAlbums = () => {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const fetchSavedAlbums = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        // Query albums owned by the current user
        const albumsQuery = query(
          collection(db, 'albums'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        
        const querySnapshot = await getDocs(albumsQuery);
        const albumsList = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Album[];
        
        setAlbums(albumsList);
      } catch (error) {
        console.error('Error fetching saved albums:', error);
        setError('Failed to load saved albums. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchSavedAlbums();
  }, [user]);

  const navigateToAlbumPreview = (albumId: string) => {
    router.push(`/albums/${albumId}`);
  };

  const continueEditing = (eventId: string) => {
    router.push({
      pathname: '/events/album',
      query: { 
        eventId: eventId,
        action: 'edit'
      }
    });
  };

  if (loading) {
    return <div>Loading your saved albums...</div>;
  }

  if (error) {
    return <div style={{ color: 'red' }}>{error}</div>;
  }

  if (albums.length === 0) {
    return <div>You don't have any saved albums yet. Create your first one!</div>;
  }

  // Styling
  const styles = {
    container: {
      marginTop: '20px',
      marginBottom: '40px'
    },
    header: {
      fontSize: '20px',
      fontWeight: 'bold' as const,
      marginBottom: '15px',
      borderBottom: '1px solid #eee',
      paddingBottom: '10px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
      gap: '20px'
    },
    albumCard: {
      border: '1px solid #ddd',
      borderRadius: '8px',
      overflow: 'hidden',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      cursor: 'pointer',
      backgroundColor: '#fff',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
    },
    hoverEffect: {
      transform: 'translateY(-5px)',
      boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
    },
    coverPreview: {
      height: '150px',
      position: 'relative' as const,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    albumInfo: {
      padding: '15px'
    },
    albumTitle: {
      fontSize: '16px',
      fontWeight: 'bold' as const,
      marginBottom: '5px'
    },
    albumEvent: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '5px'
    },
    albumDate: {
      fontSize: '12px',
      color: '#999'
    },
    buttonContainer: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '10px 15px',
      borderTop: '1px solid #eee'
    },
    button: {
      padding: '6px 12px',
      borderRadius: '4px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: 'bold' as const
    },
    previewButton: {
      backgroundColor: '#4caf50',
      color: 'white'
    },
    editButton: {
      backgroundColor: '#f0f0f0',
      color: '#333'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>Your Saved Albums</div>
      <div style={styles.grid}>
        {albums.map((album) => {
          // Get the date in a readable format
          const createdDate = album.createdAt ? 
            new Date(album.createdAt.seconds * 1000).toLocaleDateString() : 
            'Unknown date';
            
          return (
            <div 
              key={album.id} 
              style={styles.albumCard}
              onMouseEnter={(e) => {
                Object.assign(e.currentTarget.style, styles.hoverEffect);
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = '';
                e.currentTarget.style.boxShadow = styles.albumCard.boxShadow as string;
              }}
            >
              <div 
                style={{
                  ...styles.coverPreview,
                  background: album.designSettings.coverImageUrl 
                    ? `url(${album.designSettings.coverImageUrl}) center/cover no-repeat`
                    : album.designSettings.coverTexture || 'linear-gradient(45deg, #f5f5f5, #ffffff)',
                  border: album.designSettings.coverBorder || '1px solid #e0e0e0',
                  boxShadow: album.designSettings.coverShadow || '0 4px 8px rgba(0,0,0,0.1)'
                }}
              >
                <div style={{ 
                  textAlign: 'center', 
                  fontFamily: album.designSettings.font,
                  padding: '10px',
                  backgroundColor: album.designSettings.coverImageUrl ? 'rgba(255, 255, 255, 0.7)' : 'transparent',
                  borderRadius: '5px',
                  margin: '0 auto'
                }}>
                  {album.title || album.eventName}
                </div>
              </div>
              <div style={styles.albumInfo}>
                <div style={styles.albumTitle}>{album.title || 'Untitled Album'}</div>
                <div style={styles.albumEvent}>Event: {album.eventName}</div>
                <div style={styles.albumDate}>Created: {createdDate}</div>
              </div>
              <div style={styles.buttonContainer}>
                <button 
                  style={{...styles.button, ...styles.previewButton}} 
                  onClick={() => navigateToAlbumPreview(album.id)}
                >
                  View
                </button>
                <button 
                  style={{...styles.button, ...styles.editButton}} 
                  onClick={() => continueEditing(album.eventId)}
                >
                  Edit
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SavedAlbums; 