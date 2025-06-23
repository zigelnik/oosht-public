import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';

interface Album {
  id: string;
  title: string;
  eventName: string;
  createdAt: any;
  lastUpdated: any;
  designSettings: {
    cover: string;
    layout: string;
    font: string;
    color: string;
    coverTexture: string;
    coverBorder: string;
    coverShadow: string;
  };
  status: string;
  eventId: string;
  ownerId: string;
}

const AlbumsPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user's albums
  useEffect(() => {
    if (!loading && user) {
      fetchUserAlbums();
    }
  }, [user, loading]);

  const fetchUserAlbums = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Query albums owned by the current user
      const albumsQuery = query(
        collection(db, 'albums'),
        where('ownerId', '==', user?.uid),
        orderBy('lastUpdated', 'desc')
      );
      
      const querySnapshot = await getDocs(albumsQuery);
      const albumsList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        status: doc.data().status || 'draft' // Default to draft if status not specified
      })) as Album[];
      
      setAlbums(albumsList);
    } catch (error) {
      console.error('Error fetching albums:', error);
      setError('Failed to load albums. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const navigateToAlbumPreview = (albumId: string) => {
    router.push(`/albums/${albumId}`);
  };

  const handleEditAlbum = (e: React.MouseEvent, albumId: string, eventId: string) => {
    e.stopPropagation();
    router.push({
      pathname: '/events/album',
      query: { 
        eventId: eventId,
        albumId: albumId,
        action: 'edit'
      }
    });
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

  // Styles
  const styles = {
    container: {
      padding: '20px',
      maxWidth: '1200px',
      margin: '0 auto'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '30px'
    },
    createButton: {
      padding: '10px 20px',
      backgroundColor: '#4caf50',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer',
      fontWeight: 'bold' as const,
      fontSize: '16px',
      transition: 'background-color 0.2s'
    },
    createSection: {
      backgroundColor: '#f9f9f9',
      borderRadius: '8px',
      padding: '30px',
      textAlign: 'center' as const,
      marginBottom: '40px'
    },
    albumsSection: {
      marginTop: '40px'
    },
    sectionTitle: {
      fontSize: '22px',
      marginBottom: '20px',
      borderBottom: '1px solid #eee',
      paddingBottom: '10px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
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
    albumCover: {
      height: '160px',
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
      marginBottom: '5px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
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
    viewButton: {
      backgroundColor: '#4caf50',
      color: 'white'
    },
    editButton: {
      backgroundColor: '#f0f0f0',
      color: '#333'
    },
    statusTag: {
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 'bold' as const,
      textTransform: 'uppercase' as const
    },
    draftTag: {
      backgroundColor: '#ffecb3',
      color: '#ff8f00'
    },
    publishedTag: {
      backgroundColor: '#c8e6c9',
      color: '#2e7d32'
    },
    noAlbums: {
      textAlign: 'center' as const,
      padding: '40px',
      color: '#666',
      backgroundColor: '#f5f5f5',
      borderRadius: '8px'
    }
  };

  return (
    <div className="album-page-container" style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h1>Photo Albums</h1>
        </div>

        {/* Create New Album Section */}
        <div style={styles.createSection}>
          <h2>Create a New Photo Album</h2>
          <p>Showcase your event memories with beautiful digital photo albums</p>
          <div style={{ marginTop: '20px' }}>
            <Link href="/events/album">
              <button style={styles.createButton}>
                Start Creating a New Album
              </button>
            </Link>
          </div>
        </div>

        {/* Previously Created Albums Section */}
        <div style={styles.albumsSection}>
          <h2 style={styles.sectionTitle}>Your Albums</h2>

          {isLoading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>
              Loading your albums...
            </div>
          ) : error ? (
            <div style={{ color: 'red', padding: '20px' }}>
              {error}
            </div>
          ) : albums.length === 0 ? (
            <div style={styles.noAlbums}>
              <p>You haven't created any albums yet.</p>
              <p>Click the button above to create your first album!</p>
            </div>
          ) : (
            <div style={styles.grid}>
              {albums.map((album) => {
                // Format the date
                const updatedDate = album.lastUpdated ? 
                  new Date(album.lastUpdated.seconds * 1000).toLocaleDateString() : 
                  new Date(album.createdAt.seconds * 1000).toLocaleDateString();

                // Status tag styling
                const statusTagStyle = {
                  ...styles.statusTag,
                  ...(album.status === 'published' ? styles.publishedTag : styles.draftTag)
                };

                return (
                  <div 
                    key={album.id} 
                    style={styles.albumCard}
                    onClick={() => navigateToAlbumPreview(album.id)}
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
                        ...styles.albumCover,
                        background: album.designSettings?.coverTexture || 'linear-gradient(45deg, #f5f5f5, #ffffff)',
                        border: album.designSettings?.coverBorder || '1px solid #e0e0e0',
                        boxShadow: album.designSettings?.coverShadow || '0 4px 8px rgba(0,0,0,0.1)'
                      }}
                    >
                      <div style={{ 
                        textAlign: 'center', 
                        fontFamily: album.designSettings?.font || 'Arial',
                        padding: '10px'
                      }}>
                        {album.title || album.eventName}
                      </div>
                    </div>
                    <div style={styles.albumInfo}>
                      <div style={styles.albumTitle}>
                        <span>{album.title || 'Untitled Album'}</span>
                        <span style={statusTagStyle}>{album.status}</span>
                      </div>
                      <div style={styles.albumEvent}>Event: {album.eventName}</div>
                      <div style={styles.albumDate}>Last Updated: {updatedDate}</div>
                    </div>
                    <div style={styles.buttonContainer}>
                      <button 
                        style={{...styles.button, ...styles.viewButton}}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateToAlbumPreview(album.id);
                        }}
                      >
                        View
                      </button>
                      <button 
                        style={{...styles.button, ...styles.editButton}}
                        onClick={(e) => handleEditAlbum(e, album.id, album.eventId)}
                        disabled={album.status === 'published'}
                      >
                        {album.status === 'published' ? 'Locked' : 'Edit'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AlbumsPage; 