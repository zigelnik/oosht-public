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
import styles from './[galleryId].module.css';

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

  // Helper to get className based on viewport
  const getViewportClass = (baseClass: string) => {
    return `${styles[baseClass]} ${isMobile ? styles.mobile : styles.desktop}`;
  };

  const getContentClass = () => {
    if (viewMode === 'grid') {
      return isMobile ? styles.gridViewMobile : styles.gridViewDesktop;
    }
    return isMobile ? styles.singleViewMobile : styles.singleViewDesktop;
  };

  const getImageClass = () => {
    if (viewMode === 'grid') {
      return `${styles.image} ${styles.gridMode}`;
    }
    return `${styles.image} ${isMobile ? styles.singleModeMobile : styles.singleModeDesktop}`;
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
        <div className={styles.errorState}>
          <div className={styles.emptyIcon}>⚠️</div>
          <div className={styles.emptyTitle}>Gallery Not Found</div>
          <div className={styles.emptyDescription}>{error}</div>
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
        <div className={styles.errorState}>
          <div className={styles.emptyIcon}>⚠️</div>
          <div className={styles.emptyTitle}>Gallery Not Found</div>
          <div className={styles.emptyDescription}>The requested gallery could not be found.</div>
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

      <div className={styles.container}>
        {/* Header */}
        <div className={getViewportClass('header')}>
          {/* Logo */}
          <div className={getViewportClass('logoContainer')}>
            <img 
              src="/assets/oosht_logo.svg" 
              alt="Oosht" 
              className={getViewportClass('logo')}
            />
          </div>

          <div className={getViewportClass('headerContainer')}>
            {/* Left Section - View Toggle (Desktop only) */}
            <div className={getViewportClass('headerLeftSection')}>
              <div className={styles.viewToggleContainer}>
                <button
                  className={`${styles.viewToggleButton} ${viewMode === 'grid' ? styles.active : ''}`}
                  onClick={() => {
                    setViewMode('grid');
                  }}
                  aria-label="Grid view"
                >
                  <img 
                    src="/assets/gallery_grid.svg" 
                    alt="Grid view" 
                    className={styles.toggleIcon}
                  />
                </button>
                <button
                  className={`${styles.viewToggleButton} ${viewMode === 'single' ? styles.active : ''}`}
                  onClick={() => {
                    setViewMode('single');
                  }}
                  aria-label="Single view"
                >
                  <img 
                    src="/assets/gallery_onephoto.svg" 
                    alt="Single view" 
                    className={styles.toggleIcon}
                  />
                </button>
              </div>
            </div>

            {/* Center Section - Profile & Event Info */}
            <div className={getViewportClass('headerCenterSection')}>
              {/* Profile Section */}
              <div className={styles.profileSection}>
                {/* Profile Picture (using event's bgImgUrl or placeholder) */}
                {event.designSettings?.bgImgUrl ? (
                  <img
                    src={event.designSettings.bgImgUrl}
                    alt={event.name}
                    className={getViewportClass('profilePicture')}
                  />
                ) : (
                  <div className={getViewportClass('profilePicturePlaceholder')}>
                    📸
                  </div>
                )}
                
                {/* Event Name */}
                <h1 className={getViewportClass('eventName')}>{event.name}</h1>
              </div>

              {/* Event Info Layout */}
              <div className={getViewportClass('eventInfoLayout')}>
                <div className={styles.infoItem}>
                  <span className={styles.infoText}>
                    {event.date && formatDateDDMMYYYY(event.date)}
                  </span>
                </div>

                <div className={getViewportClass('infoSeparator')} />

                <div className={styles.infoItem}>
                  <span className={styles.infoText}>{event.location}</span>
                </div>

                <div className={getViewportClass('infoSeparator')} />

                <div className={styles.infoItem}>
                  <span className={styles.infoText}> {imagePosts.length} קבצים </span>
                </div>
              </div>
            </div>

            {/* Right Section - Empty for balance (Desktop only) */}
            <div className={getViewportClass('headerRightSection')} />
          </div>
        </div>

        {/* Mobile Toggle Section - Below header in white area */}
        {isMobile && (
          <div className={styles.mobileToggleSection}>
            <div className={styles.viewToggleContainer}>
              <button
                className={`${styles.viewToggleButton} ${viewMode === 'grid' ? styles.active : ''}`}
                onClick={() => {
                  setViewMode('grid');
                }}
                aria-label="Grid view"
              >
                <img 
                  src="/assets/gallery_grid.svg" 
                  alt="Grid view" 
                  className={styles.toggleIcon}
                />
              </button>
              <button
                className={`${styles.viewToggleButton} ${viewMode === 'single' ? styles.active : ''}`}
                onClick={() => {
                  setViewMode('single');
                }}
                aria-label="Single view"
              >
                <img 
                  src="/assets/gallery_onephoto.svg" 
                  alt="Single view" 
                  className={styles.toggleIcon}
                />
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div className={`${styles.content} ${getContentClass()}`}>
          {imagePosts.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📷</div>
              <div className={styles.emptyTitle}>No Photos Yet</div>
              <div className={styles.emptyDescription}>
                Photos from this event will appear here once they're uploaded and approved.
              </div>
            </div>
          ) : (
            <>
              {/* Photo Grid */}
              <div className={
                viewMode === 'grid' 
                  ? `${isMobile ? styles.grid : styles.gridDesktop} ${viewMode === 'grid' ? styles.gridMode : styles.singleMode}`
                  : `${styles.gridSingle} ${isMobile ? styles.mobile : styles.desktop}`
              }>
                {imagePosts.map((post) => (
                  <div
                    key={post.id}
                    className={
                      viewMode === 'grid' 
                        ? `${styles.imageCard} ${styles.gridMode}` 
                        : `${styles.imageCardSingle} ${isMobile ? styles.mobile : styles.desktop}`
                    }
                    onClick={() => setSelectedImage(post)}
                  >
                    <img
                      src={post.imageUrl}
                      alt={`Photo by ${post.guestName}`}
                      className={getImageClass()}
                      loading="lazy"
                    />
                    {viewMode === 'grid' && (
                      <div className={styles.imageOverlay}>
                        <div className={styles.authorName}>{post.guestName}</div>
                        <div className={styles.timestamp}>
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
            className={styles.modal}
            onClick={() => setSelectedImage(null)}
          >
            <div
              className={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className={styles.closeButton}
                onClick={() => setSelectedImage(null)}
                aria-label="Close image"
              >
                ×
              </button>
              <img
                src={selectedImage.imageUrl}
                alt={`Photo by ${selectedImage.guestName}`}
                className={styles.modalImage}
              />
              <div className={styles.modalInfo}>
                <div className={styles.modalAuthor}>
                  📸 {selectedImage.guestName}
                </div>
                <div className={styles.modalTimestamp}>
                  {formatPostTime(selectedImage.createdAt)}
                </div>
                {selectedImage.content && (
                  <div className={styles.modalContentText}>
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
