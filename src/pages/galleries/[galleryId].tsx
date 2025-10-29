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
import LoadingState from '@/components/LoadingState';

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
  const [viewMode, setViewMode] = useState<'grid' | 'single'>('grid'); // View toggle state
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile/desktop on mount and resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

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
            bgImgUrl: '',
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

  // Format date in DD/MM/YYYY format
  const formatDateDDMMYYYY = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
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
      background: 'linear-gradient(135deg, #5e4a9f 0%, #7c68b8 50%, #8e7bc4 100%)',
      color: 'white',
      padding: isMobile ? '50px 20px 40px' : '60px 20px 80px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      position: 'relative' as const,
    },
    logoContainer: {
      position: 'absolute' as const,
      top: isMobile ? '15px' : '20px',
      left: isMobile ? '15px' : '30px',
      zIndex: 10,
    },
    logo: {
      height: isMobile ? '30px' : '40px',
      width: 'auto',
      display: 'block',
    },
    headerContainer: {
      maxWidth: isMobile ? '100%' : '1400px',
      margin: '0 auto',
      display: 'flex',
      alignItems: isMobile ? 'center' : 'flex-end',
      justifyContent: 'center',
      flexDirection: isMobile ? ('column' as const) : ('row' as const),
      gap: isMobile ? '20px' : '40px',
      width: '100%',
      position: 'relative' as const,
    },
    headerLeftSection: {
      display: isMobile ? 'none' : 'flex',
      alignItems: 'flex-end',
      position: 'absolute' as const,
      left: 0,
      bottom: 0,
    },
    headerCenterSection: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      gap: isMobile ? '20px' : '35px',
      flex: '0 0 auto',
    },
    headerRightSection: {
      width: isMobile ? '0' : '230px',
      display: isMobile ? 'none' : 'block',
      position: 'absolute' as const,
      right: 0,
      bottom: 0,
    },
    viewToggleContainer: {
      display: 'inline-flex',
      gap: '8px',
      backgroundColor: '#d9d9d9',
      border: '1.5px solid #311f62',
      borderRadius: '30px',
      padding: '5px',
    },
    viewToggleButton: {
      padding: '10px 16px',
      border: 'none',
      backgroundColor: 'transparent',
      borderRadius: '25px',
      cursor: 'pointer',
      fontSize: '18px',
      fontWeight: '600',
      color: '#311f62',
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: '50px',
    },
    toggleIcon: {
      width: '20px',
      height: '20px',
      display: 'block',
    },
    viewToggleButtonActive: {
      backgroundColor: '#fff',
      color: '#311f62',
      boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
    },
    profileSection: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      gap: '15px',
    },
    profilePicture: {
      width: isMobile ? '93px' : '140px',
      height: isMobile ? '93px' : '140px',
      borderRadius: '50%',
      objectFit: 'cover' as const,
      border: 'none',
      boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
    },
    profilePicturePlaceholder: {
      width: isMobile ? '93px' : '140px',
      height: isMobile ? '93px' : '140px',
      borderRadius: '50%',
      backgroundColor: '#fff',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: isMobile ? '40px' : '56px',
      color: '#5e4a9f',
      boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
    },
    eventName: {
      fontSize: isMobile ? '1.6rem' : '2.5rem',
      fontWeight: '600',
      color: 'white',
      textAlign: 'center' as const,
      margin: 0,
    },
    mobileToggleSection: {
      backgroundColor: '#fff',
      padding: '20px',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
    },
    eventInfoLayout: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: isMobile ? '15px' : '25px',
      flexWrap: 'wrap' as const,
      fontSize: isMobile ? '0.82rem' : '1.25rem',
      color: 'white',
    },
    infoItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      color: 'white',
      fontWeight: '400',
      direction: 'rtl' as const,
    },
    infoSeparator: {
      width: '3px',
      height: isMobile ? '24px' : '37px',
      backgroundColor: 'rgb(255, 255, 255)',
    },
    infoIcon: {
      fontSize: '18px',
    },
    infoText: {
      fontWeight: '400',
    },
    content: {
      maxWidth: viewMode === 'grid' ? '100%' : (isMobile ? '100%' : '1200px'),
      margin: '0 auto',
      padding: viewMode === 'grid' 
        ? (isMobile ? '30px 20px' : '60px 40px')
        : (isMobile ? '30px 20px' : '60px 20px'),
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: viewMode === 'grid' ? 'repeat(2, 1fr)' : '1fr',
      gap: '20px',
      marginBottom: '40px',
    },
    gridDesktop: {
      display: 'grid',
      gridTemplateColumns: viewMode === 'grid' ? 'repeat(4, 1fr)' : '1fr',
      gap: '27px',
      marginBottom: '40px',
    },
    gridSingle: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      gap: isMobile ? '29px' : '80px',
      marginBottom: '40px',
    },
    imageCard: {
      position: 'relative' as const,
      borderRadius: '12px',
      overflow: 'hidden',
      cursor: 'pointer',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      backgroundColor: '#f5f5f5',
      aspectRatio: viewMode === 'grid' ? '1' : 'auto',
    },
    imageCardSingle: {
      position: 'relative' as const,
      borderRadius: isMobile ? '12px' : '0px',
      overflow: 'hidden',
      cursor: 'pointer',
      transition: 'transform 0.3s ease, box-shadow 0.3s ease',
      backgroundColor: 'transparent',
      boxShadow: 'none',
      maxWidth: isMobile ? '100%' : '1200px',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    imageCardHover: {
      transform: 'scale(1.02)',
      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.15)',
    },
    image: {
      width: '100%',
      height: viewMode === 'grid' ? '100%' : 'auto',
      objectFit: viewMode === 'grid' ? ('cover' as const) : ('contain' as const),
      display: 'block',
      maxHeight: viewMode === 'single' ? (isMobile ? '472px' : '800px') : 'none',
      backgroundColor: viewMode === 'single' ? 'transparent' : '#fff',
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
        <LoadingState srText="Loading gallery…" />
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
          {/* Logo */}
          <div style={styles.logoContainer}>
            <img 
              src="/assets/oosht_logo.svg" 
              alt="Oosht" 
              style={styles.logo}
            />
          </div>

          <div style={styles.headerContainer}>
            {/* Left Section - View Toggle (Desktop only) */}
            <div style={styles.headerLeftSection}>
              <div style={styles.viewToggleContainer}>
                <button
                  style={{
                    ...styles.viewToggleButton,
                    ...(viewMode === 'grid' ? styles.viewToggleButtonActive : {})
                  }}
                  onClick={() => {
                    setViewMode('grid');
                  }}
                  aria-label="Grid view"
                >
                  <img 
                    src="/assets/gallery_grid.svg" 
                    alt="Grid view" 
                    style={styles.toggleIcon}
                  />
                </button>
                <button
                  style={{
                    ...styles.viewToggleButton,
                    ...(viewMode === 'single' ? styles.viewToggleButtonActive : {})
                  }}
                  onClick={() => {
                    setViewMode('single');
                  }}
                  aria-label="Single view"
                >
                  <img 
                    src="/assets/gallery_onephoto.svg" 
                    alt="Single view" 
                    style={styles.toggleIcon}
                  />
                </button>
              </div>
            </div>

            {/* Center Section - Profile & Event Info */}
            <div style={styles.headerCenterSection}>
              {/* Profile Section */}
              <div style={styles.profileSection}>
                {/* Profile Picture (using event's bgImgUrl or placeholder) */}
                {event.designSettings?.bgImgUrl ? (
                  <img
                    src={event.designSettings.bgImgUrl}
                    alt={event.name}
                    style={styles.profilePicture}
                  />
                ) : (
                  <div style={styles.profilePicturePlaceholder}>
                    📸
                  </div>
                )}
                
                {/* Event Name */}
                <h1 style={styles.eventName}>{event.name}</h1>
              </div>

              {/* Event Info Layout */}
              <div style={styles.eventInfoLayout}>
                <div style={styles.infoItem}>
                  <span style={styles.infoText}>
                    {event.date && formatDateDDMMYYYY(event.date)}
                  </span>
                </div>

                <div style={styles.infoSeparator} />

                <div style={styles.infoItem}>
                  <span style={styles.infoText}>{event.location}</span>
                </div>

                <div style={styles.infoSeparator} />

                <div style={styles.infoItem}>
                  <span style={styles.infoText}> {imagePosts.length} קבצים </span>
                </div>
              </div>
            </div>

            {/* Right Section - Empty for balance (Desktop only) */}
            <div style={styles.headerRightSection} />
          </div>
        </div>

        {/* Mobile Toggle Section - Below header in white area */}
        {isMobile && (
          <div style={styles.mobileToggleSection}>
            <div style={styles.viewToggleContainer}>
              <button
                style={{
                  ...styles.viewToggleButton,
                  ...(viewMode === 'grid' ? styles.viewToggleButtonActive : {})
                }}
                onClick={() => {
                  setViewMode('grid');
                }}
                aria-label="Grid view"
              >
                <img 
                  src="/assets/gallery_grid.svg" 
                  alt="Grid view" 
                  style={styles.toggleIcon}
                />
              </button>
              <button
                style={{
                  ...styles.viewToggleButton,
                  ...(viewMode === 'single' ? styles.viewToggleButtonActive : {})
                }}
                onClick={() => {
                  setViewMode('single');
                }}
                aria-label="Single view"
              >
                <img 
                  src="/assets/gallery_onephoto.svg" 
                  alt="Single view" 
                  style={styles.toggleIcon}
                />
              </button>
            </div>
          </div>
        )}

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
              {/* Photo Grid */}
              <div style={viewMode === 'grid' ? (isMobile ? styles.grid : styles.gridDesktop) : styles.gridSingle}>
                {imagePosts.map((post) => (
                  <div
                    key={post.id}
                    style={viewMode === 'grid' ? styles.imageCard : styles.imageCardSingle}
                    onMouseEnter={(e) => {
                      if (viewMode === 'grid') {
                        Object.assign(e.currentTarget.style, styles.imageCardHover);
                      }
                    }}
                    onMouseLeave={(e) => {
                      Object.assign(e.currentTarget.style, viewMode === 'grid' ? styles.imageCard : styles.imageCardSingle);
                    }}
                    onClick={() => setSelectedImage(post)}
                  >
                    <img
                      src={post.imageUrl}
                      alt={`Photo by ${post.guestName}`}
                      style={styles.image}
                      loading="lazy"
                    />
                    {viewMode === 'grid' && (
                      <div style={styles.imageOverlay}>
                        <div style={styles.authorName}>{post.guestName}</div>
                        <div style={styles.timestamp}>
                          {formatPostTime(post.createdAt)}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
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
