/**
 * Public Gallery Page
 * 
 * This page displays event photos in a beautiful, shareable format.
 * It's accessible to anyone with the URL and doesn't require authentication.
 * The page includes social media optimization and sharing features.
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { collection, query, where, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Post, EventData } from '@/components/liveFeed/types';

export const dynamic = 'force-dynamic';

export async function getServerSideProps() {
  // Disable static optimisation so that this dynamic route is always
  // rendered at request time (needed for Vercel deployment)
  return {
    props: {},
  };
}

const PublicGalleryPage = () => {
  const router = useRouter();
  const { galleryId } = router.query;
  const [event, setEvent] = useState<EventData | null>(null);
  const [imagePosts, setImagePosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<Post | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  
  const PHOTOS_PER_PAGE = 12; // More photos per page for public gallery

  // Fetch event data
  useEffect(() => {
    if (!galleryId) return;
    
    const fetchEventData = async () => {
      try {
        const eventDocRef = doc(db, 'events', galleryId as string);
        const eventDoc = await getDoc(eventDocRef);
        
        if (!eventDoc.exists()) {
          setError('Gallery not found');
          setIsLoading(false);
          return;
        }
        
        const eventData = eventDoc.data();
        setEvent({
          id: eventDoc.id,
          name: eventData.name,
          date: eventData.date,
          type: eventData.type,
          location: eventData.location,
          liveFeedUrl: eventData.liveFeedUrl,
          moderationEnabled: eventData.moderationEnabled || false,
          designSettings: eventData.designSettings || {
            theme: 'Default',
            primaryColor: '#4CAF50',
            secondaryColor: '#2196F3',
            font: 'Arial, sans-serif',
            logoUrl: '',
          }
        });
      } catch (err) {
        console.error('Error fetching event:', err);
        setError('Failed to load gallery');
        setIsLoading(false);
      }
    };
    
    fetchEventData();
  }, [galleryId]);

  // Fetch image posts from Firestore
  useEffect(() => {
    if (!galleryId) return;

    try {
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', galleryId),
        where('type', '==', 'image'),
        where('status', '==', 'approved'), // Only show approved images
        orderBy('createdAt', 'desc')
      );

      const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
        const fetchedPosts: Post[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          fetchedPosts.push({
            id: doc.id,
            ...data
          } as Post);
        });

        setImagePosts(fetchedPosts);
        setIsLoading(false);
      }, (error) => {
        console.error("Error fetching image posts:", error);
        setError('Failed to load gallery images');
        setIsLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error("Error in posts effect:", error);
      setError('Failed to load gallery images');
      setIsLoading(false);
    }
  }, [galleryId]);

  // Format timestamp for display
  const formatPostTime = (timestamp: any) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Pagination logic
  const totalPages = Math.ceil(imagePosts.length / PHOTOS_PER_PAGE);
  const startIndex = (currentPage - 1) * PHOTOS_PER_PAGE;
  const endIndex = startIndex + PHOTOS_PER_PAGE;
  const currentPhotos = imagePosts.slice(startIndex, endIndex);

  // Pagination handlers
  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Share functionality
  const shareGallery = async () => {
    const url = window.location.href;
    const title = `${event?.name} - Photo Gallery`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Check out photos from ${event?.name}`,
          url,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(url);
        alert('Gallery URL copied to clipboard!');
      } catch (err) {
        console.log('Error copying to clipboard:', err);
      }
    }
  };

  // Styles
  const styles = {
    container: {
      minHeight: '100vh',
      backgroundColor: '#f8f9fa',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    },
    header: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '60px 20px',
      textAlign: 'center' as const,
    },
    headerTitle: {
      fontSize: '3rem',
      fontWeight: 'bold',
      marginBottom: '10px',
      textShadow: '0 2px 4px rgba(0,0,0,0.3)',
    },
    headerSubtitle: {
      fontSize: '1.2rem',
      opacity: 0.9,
      marginBottom: '20px',
    },
    headerMeta: {
      display: 'flex',
      justifyContent: 'center',
      gap: '30px',
      flexWrap: 'wrap' as const,
      fontSize: '1rem',
      opacity: 0.8,
    },
    metaItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    shareButton: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      color: 'white',
      border: '2px solid rgba(255, 255, 255, 0.3)',
      borderRadius: '25px',
      padding: '12px 24px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      marginTop: '20px',
    },
    content: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '40px 20px',
    },
    statsBar: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '20px',
      marginBottom: '30px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap' as const,
      gap: '20px',
    },
    statsText: {
      fontSize: '1.1rem',
      color: '#666',
      fontWeight: '500',
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '20px',
      marginBottom: '40px',
    },
    imageCard: {
      position: 'relative' as const,
      borderRadius: '12px',
      overflow: 'hidden',
      cursor: 'pointer',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      backgroundColor: '#f5f5f5',
      aspectRatio: '1',
    },
    imageCardHover: {
      transform: 'scale(1.02)',
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.15)',
    },
    image: {
      width: '100%',
      height: '100%',
      objectFit: 'cover' as const,
      display: 'block',
    },
    imageOverlay: {
      position: 'absolute' as const,
      bottom: 0,
      left: 0,
      right: 0,
      background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.8))',
      color: 'white',
      padding: '15px',
      fontSize: '14px',
    },
    authorName: {
      fontWeight: 'bold',
      marginBottom: '4px',
      fontSize: '16px',
    },
    timestamp: {
      opacity: 0.9,
      fontSize: '12px',
    },
    pagination: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '10px',
      marginTop: '40px',
    },
    paginationButton: {
      padding: '10px 16px',
      border: '2px solid #e0e0e0',
      backgroundColor: 'white',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '600',
      transition: 'all 0.2s ease',
    },
    paginationButtonActive: {
      backgroundColor: '#667eea',
      color: 'white',
      borderColor: '#667eea',
    },
    paginationButtonDisabled: {
      backgroundColor: '#f5f5f5',
      color: '#ccc',
      cursor: 'not-allowed',
      borderColor: '#e0e0e0',
    },
    paginationInfo: {
      fontSize: '14px',
      color: '#666',
      margin: '0 15px',
      fontWeight: '500',
    },
    modal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.95)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    },
    modalContent: {
      position: 'relative' as const,
      maxWidth: '90vw',
      maxHeight: '90vh',
      backgroundColor: 'white',
      borderRadius: '12px',
      overflow: 'hidden',
    },
    modalImage: {
      width: '100%',
      height: 'auto',
      maxHeight: '80vh',
      objectFit: 'contain' as const,
    },
    modalInfo: {
      padding: '25px',
      backgroundColor: 'white',
    },
    modalAuthor: {
      fontSize: '18px',
      fontWeight: 'bold',
      marginBottom: '8px',
      color: '#333',
    },
    modalTimestamp: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '8px',
    },
    modalContentText: {
      fontSize: '14px',
      color: '#333',
      lineHeight: '1.4',
    },
    closeButton: {
      position: 'absolute' as const,
      top: '15px',
      right: '15px',
      background: 'rgba(0, 0, 0, 0.7)',
      color: 'white',
      border: 'none',
      borderRadius: '50%',
      width: '45px',
      height: '45px',
      cursor: 'pointer',
      fontSize: '24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingState: {
      textAlign: 'center' as const,
      padding: '100px 20px',
      color: '#666',
    },
    errorState: {
      textAlign: 'center' as const,
      padding: '100px 20px',
      color: '#d32f2f',
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '100px 20px',
      color: '#666',
    },
    emptyIcon: {
      fontSize: '64px',
      marginBottom: '20px',
      opacity: 0.5,
    },
    emptyTitle: {
      fontSize: '24px',
      fontWeight: 'bold',
      marginBottom: '12px',
    },
    emptyDescription: {
      fontSize: '16px',
      lineHeight: '1.5',
    },
  };

  if (isLoading) {
    return (
      <>
        <Head>
          <title>Loading Gallery...</title>
        </Head>
        <div style={styles.loadingState}>
          <div style={styles.emptyIcon}>📸</div>
          <div>Loading gallery...</div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Head>
          <title>Gallery Not Found</title>
        </Head>
        <div style={styles.errorState}>
          <div style={styles.emptyIcon}>⚠️</div>
          <div style={styles.emptyTitle}>Gallery Not Found</div>
          <div style={styles.emptyDescription}>{error}</div>
        </div>
      </>
    );
  }

  if (!event) {
    return (
      <>
        <Head>
          <title>Gallery Not Found</title>
        </Head>
        <div style={styles.errorState}>
          <div style={styles.emptyIcon}>⚠️</div>
          <div style={styles.emptyTitle}>Gallery Not Found</div>
          <div style={styles.emptyDescription}>The requested gallery could not be found.</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>{event.name} - Photo Gallery</title>
        <meta name="description" content={`Photo gallery from ${event.name} event`} />
        <meta property="og:title" content={`${event.name} - Photo Gallery`} />
        <meta property="og:description" content={`Photo gallery from ${event.name} event`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={typeof window !== 'undefined' ? window.location.href : ''} />
        {imagePosts.length > 0 && (
          <meta property="og:image" content={imagePosts[0].imageUrl} />
        )}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${event.name} - Photo Gallery`} />
        <meta name="twitter:description" content={`Photo gallery from ${event.name} event`} />
        {imagePosts.length > 0 && (
          <meta name="twitter:image" content={imagePosts[0].imageUrl} />
        )}
      </Head>

      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>{event.name}</h1>
          <p style={styles.headerSubtitle}>Photo Gallery</p>
          
          <div style={styles.headerMeta}>
            <div style={styles.metaItem}>
              <span>📅</span>
              <span>{event.date && new Date(event.date).toLocaleDateString()}</span>
            </div>
            <div style={styles.metaItem}>
              <span>📍</span>
              <span>{event.location}</span>
            </div>
            <div style={styles.metaItem}>
              <span>📸</span>
              <span>{imagePosts.length} Photos</span>
            </div>
          </div>

          <button
            style={styles.shareButton}
            onClick={shareGallery}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            }}
          >
            📤 Share Gallery
          </button>
        </div>

        {/* Content */}
        <div style={styles.content}>
          {imagePosts.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📷</div>
              <div style={styles.emptyTitle}>No Photos Yet</div>
              <div style={styles.emptyDescription}>
                Photos from this event will appear here once they're uploaded and approved.
              </div>
            </div>
          ) : (
            <>
              {/* Stats Bar */}
              <div style={styles.statsBar}>
                <div style={styles.statsText}>
                  Showing {startIndex + 1}-{Math.min(endIndex, imagePosts.length)} of {imagePosts.length} photos
                </div>
                <div style={styles.statsText}>
                  {totalPages > 1 && `Page ${currentPage} of ${totalPages}`}
                </div>
              </div>

              {/* Photo Grid */}
              <div style={styles.grid}>
                {currentPhotos.map((post) => (
                  <div
                    key={post.id}
                    style={styles.imageCard}
                    onMouseEnter={(e) => {
                      Object.assign(e.currentTarget.style, styles.imageCardHover);
                    }}
                    onMouseLeave={(e) => {
                      Object.assign(e.currentTarget.style, styles.imageCard);
                    }}
                    onClick={() => setSelectedImage(post)}
                  >
                    <img
                      src={post.imageUrl}
                      alt={`Photo by ${post.guestName}`}
                      style={styles.image}
                      loading="lazy"
                    />
                    <div style={styles.imageOverlay}>
                      <div style={styles.authorName}>{post.guestName}</div>
                      <div style={styles.timestamp}>
                        {formatPostTime(post.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={styles.pagination}>
                  <button
                    style={{
                      ...styles.paginationButton,
                      ...(currentPage === 1 ? styles.paginationButtonDisabled : {})
                    }}
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                  >
                    ← Previous
                  </button>
                  
                  <div style={styles.paginationInfo}>
                    Page {currentPage} of {totalPages}
                  </div>
                  
                  {/* Page numbers */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                    const shouldShow = 
                      page === 1 || 
                      page === totalPages || 
                      Math.abs(page - currentPage) <= 1;
                    
                    if (!shouldShow) {
                      if (page === 2 && currentPage > 3) {
                        return <span key={`ellipsis-start`} style={{ margin: '0 5px' }}>...</span>;
                      }
                      if (page === totalPages - 1 && currentPage < totalPages - 2) {
                        return <span key={`ellipsis-end`} style={{ margin: '0 5px' }}>...</span>;
                      }
                      return null;
                    }
                    
                    return (
                      <button
                        key={page}
                        style={{
                          ...styles.paginationButton,
                          ...(page === currentPage ? styles.paginationButtonActive : {})
                        }}
                        onClick={() => goToPage(page)}
                      >
                        {page}
                      </button>
                    );
                  })}
                  
                  <button
                    style={{
                      ...styles.paginationButton,
                      ...(currentPage === totalPages ? styles.paginationButtonDisabled : {})
                    }}
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal for expanded image view */}
        {selectedImage && (
          <div
            style={styles.modal}
            onClick={() => setSelectedImage(null)}
          >
            <div
              style={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                style={styles.closeButton}
                onClick={() => setSelectedImage(null)}
                aria-label="Close image"
              >
                ×
              </button>
              <img
                src={selectedImage.imageUrl}
                alt={`Photo by ${selectedImage.guestName}`}
                style={styles.modalImage}
              />
              <div style={styles.modalInfo}>
                <div style={styles.modalAuthor}>
                  📸 {selectedImage.guestName}
                </div>
                <div style={styles.modalTimestamp}>
                  {formatPostTime(selectedImage.createdAt)}
                </div>
                {selectedImage.content && (
                  <div style={styles.modalContentText}>
                    {selectedImage.content}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default PublicGalleryPage;
