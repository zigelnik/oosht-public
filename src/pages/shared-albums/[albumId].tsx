import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/router';
import { getDoc, doc, getFirestore } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import Link from 'next/link';

// Dynamically import HTMLFlipBook with no SSR
const HTMLFlipBook = dynamic(
  () => import('react-pageflip').then((mod) => mod.default),
  { ssr: false }
);

interface Photo {
  id: string;
  imageData?: string;
  isUploaded?: boolean;
}

interface Album {
  eventId: string;
  style: string;
  backgroundColor: string;
  fontFamily: string;
  coverTitle: string;
  photoRefs?: Photo[];
  photos?: Photo[]; // For localStorage fallback
  createdAt: any;
  eventName: string;
}

// Page component for the flip book
const Page = React.forwardRef(({ content, backgroundColor, fontFamily }: any, ref: any) => {
  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: backgroundColor || '#fff',
        fontFamily: fontFamily || 'Arial, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        boxSizing: 'border-box',
        boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
        position: 'relative',
        borderRadius: '5px',
        overflow: 'hidden'
      }}
    >
      {/* Add paper texture overlay for realistic look */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: 'url(https://www.transparenttextures.com/patterns/cream-paper.png)',
        opacity: 0.4,
        mixBlendMode: 'multiply',
        pointerEvents: 'none',
      }} />
      
      {content}
    </div>
  );
});

Page.displayName = 'Page';

const SharedAlbumPage = () => {
  const router = useRouter();
  const { albumId } = router.query;
  const [album, setAlbum] = useState<Album | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const bookRef = useRef<any>(null);

  useEffect(() => {
    const fetchAlbum = async () => {
      if (!albumId) return;

      try {
        setLoading(true);
        setError(null);

        // First try: Check localStorage for fallback data
        if (typeof window !== 'undefined') {
          const fallbackData = localStorage.getItem(`temp_album_${albumId}`);
          if (fallbackData) {
            try {
              const parsedData = JSON.parse(fallbackData);
              setAlbum({
                eventId: parsedData.eventId,
                style: parsedData.style,
                backgroundColor: parsedData.backgroundColor,
                fontFamily: parsedData.fontFamily,
                coverTitle: parsedData.coverTitle,
                eventName: parsedData.eventName,
                createdAt: parsedData.createdAt,
              });
              setPhotos(parsedData.photos || []);
              setUsingFallback(true);
              setLoading(false);
              return;
            } catch (e) {
              console.error('Error parsing fallback data:', e);
            }
          }
        }

        // Try Firestore if fallback didn't work
        try {
          // Get the album data
          const albumDoc = await getDoc(doc(db, 'public_albums', albumId as string));
          
          if (!albumDoc.exists()) {
            setError('Album not found');
            setLoading(false);
            return;
          }

          const albumData = albumDoc.data() as Album;
          setAlbum(albumData);

          // Fetch photos based on photoRefs
          const fetchedPhotos: Photo[] = [];
          
          // Process each photo reference
          for (const photoRef of albumData.photoRefs || []) {
            if (photoRef.isUploaded) {
              // For uploaded photos, we should show a placeholder
              fetchedPhotos.push({
                id: photoRef.id,
                // Use a placeholder image
                imageData: 'https://via.placeholder.com/400x300?text=Photo+Not+Available',
                isUploaded: true
              });
            } else {
              // For photos from posts collection, fetch the data
              try {
                const postDoc = await getDoc(doc(db, 'posts', photoRef.id));
                if (postDoc.exists()) {
                  const postData = postDoc.data();
                  fetchedPhotos.push({
                    id: photoRef.id,
                    imageData: postData.imageData,
                    isUploaded: false
                  });
                } else {
                  // Post doesn't exist, add placeholder
                  fetchedPhotos.push({
                    id: photoRef.id,
                    imageData: 'https://via.placeholder.com/400x300?text=Photo+Unavailable',
                    isUploaded: true
                  });
                }
              } catch (err) {
                console.error(`Error fetching photo ${photoRef.id}:`, err);
                // Add a placeholder for the failed photo
                fetchedPhotos.push({
                  id: photoRef.id,
                  imageData: 'https://via.placeholder.com/400x300?text=Photo+Error',
                  isUploaded: true
                });
              }
            }
          }

          // Ensure we always have at least the album data even if no photos load
          setPhotos(fetchedPhotos);
          setLoading(false);
        } catch (firestoreError) {
          console.error('Error accessing Firestore:', firestoreError);
          setError('Unable to access album data. This might be due to browser restrictions or network issues.');
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching album:', err);
        setError('Failed to load the album');
        setLoading(false);
      }
    };

    fetchAlbum();
  }, [albumId]);

  // Generate pages for the flip book
  const generatePages = () => {
    if (!album) return [];

    const pages = [];
    
    // Cover page
    pages.push(
      <Page
        key="cover"
        backgroundColor={album.backgroundColor}
        fontFamily={album.fontFamily}
        content={
          <div style={{ 
            textAlign: 'center',
            width: '100%',
            padding: '20px', 
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.7), rgba(255,255,255,0))', 
            borderRadius: '5px',
            position: 'relative'
          }}>
            <h1 style={{ 
              fontSize: '32px', 
              marginBottom: '20px',
              color: '#333',
              textShadow: '1px 1px 2px rgba(0,0,0,0.1)'
            }}>
              {album.coverTitle || album.eventName}
            </h1>
            <p style={{ 
              fontSize: '16px',
              fontStyle: 'italic',
              color: '#555'
            }}>
              {album.eventName}
            </p>
            {usingFallback && (
              <p style={{
                fontSize: '12px',
                color: '#999',
                marginTop: '10px',
              }}>
                Viewing in fallback mode
              </p>
            )}
            <div style={{
              marginTop: '30px',
              fontSize: '14px',
              color: '#777',
              fontStyle: 'italic'
            }}>
              flip page to view album
            </div>
          </div>
        }
      />
    );
    
    // Photo pages
    photos.forEach((photo, index) => {
      if (!photo.imageData) return; // Skip photos with no image data
      
      pages.push(
        <Page
          key={`photo-${photo.id}`}
          backgroundColor={album.backgroundColor}
          fontFamily={album.fontFamily}
          content={
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
              <img
                src={photo.imageData}
                alt={`Album photo ${index + 1}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: '85%',
                  objectFit: 'contain',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                  border: '10px solid white',
                }}
                onError={(e) => {
                  // Handle image loading errors
                  (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                }}
              />
              {photo.isUploaded && (
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '10px 15px',
                  borderRadius: '5px',
                  fontSize: '14px'
                }}>
                  This photo is not available in shared view
                </div>
              )}
              <div style={{
                position: 'absolute',
                bottom: '15px',
                left: '0',
                right: '0',
                textAlign: 'center',
                color: '#555',
                fontSize: '14px',
                padding: '5px'
              }}>
                Page {index + 1} of {photos.length}
              </div>
            </div>
          }
        />
      );
    });
    
    return pages;
  };

  // Styles
  const styles = {
    container: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      backgroundColor: '#f8f9fa'
    },
    title: {
      fontSize: '28px',
      marginBottom: '20px',
      textAlign: 'center' as const,
      color: '#333'
    },
    albumFrame: {
      background: 'linear-gradient(to bottom, #f0f0f0, #ddd)',
      borderRadius: '10px',
      padding: '20px',
      boxShadow: '0 0 30px rgba(0,0,0,0.15) inset, 0 5px 10px rgba(0,0,0,0.1)',
      border: '1px solid #ccc',
      marginBottom: '30px',
      width: '100%',
      maxWidth: '1000px'
    },
    flipbookContainer: {
      margin: '0 auto',
      borderRadius: '10px',
      boxShadow: '0 10px 60px rgba(0,0,0,0.1), 0 0 10px rgba(0,0,0,0.1) inset',
      overflow: 'hidden',
      padding: '20px',
      background: '#f5f5f5'
    },
    instructions: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '20px',
      textAlign: 'center' as const
    },
    loading: {
      fontSize: '18px',
      color: '#666',
      textAlign: 'center' as const,
      margin: '50px 0'
    },
    error: {
      color: '#d32f2f',
      backgroundColor: '#ffebee',
      padding: '15px',
      borderRadius: '4px',
      textAlign: 'center' as const,
      maxWidth: '600px',
      margin: '50px auto'
    },
    footer: {
      marginTop: '30px',
      fontSize: '14px',
      color: '#777',
      textAlign: 'center' as const
    },
    backButton: {
      padding: '8px 16px',
      backgroundColor: '#f0f0f0',
      color: '#333',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer',
      marginBottom: '20px',
      fontWeight: 'bold' as const
    },
    logoContainer: {
      marginBottom: '20px',
      textAlign: 'center' as const
    },
    logo: {
      fontSize: '24px',
      fontWeight: 'bold' as const,
      color: '#4caf50',
      textDecoration: 'none'
    }
  };

  // Loading state
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.logoContainer}>
          <Link href="/">
            <span style={styles.logo}>Event Live Feed</span>
          </Link>
        </div>
        <div style={styles.loading}>
          Loading album...
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.logoContainer}>
          <Link href="/">
            <span style={styles.logo}>Event Live Feed</span>
          </Link>
        </div>
        <div style={styles.error}>
          {error}
        </div>
        <button style={styles.backButton} onClick={() => router.push('/')}>
          Back to Home
        </button>
      </div>
    );
  }

  // No album or no photos
  if (!album) {
    return (
      <div style={styles.container}>
        <div style={styles.logoContainer}>
          <Link href="/">
            <span style={styles.logo}>Event Live Feed</span>
          </Link>
        </div>
        <div style={styles.error}>
          This album is unavailable.
        </div>
        <button style={styles.backButton} onClick={() => router.push('/')}>
          Back to Home
        </button>
      </div>
    );
  }

  // Album exists but has no photos
  if (photos.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.logoContainer}>
          <Link href="/">
            <span style={styles.logo}>Event Live Feed</span>
          </Link>
        </div>
        <h1 style={styles.title}>{album.coverTitle || album.eventName}</h1>
        <div style={styles.error}>
          This album is empty. No photos could be loaded.
        </div>
        <button style={styles.backButton} onClick={() => router.push('/')}>
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{album.coverTitle || album.eventName} | Shared Album</title>
        <meta name="description" content={`View this shared photo album from ${album.eventName}`} />
      </Head>

      <div style={styles.container}>
        <div style={styles.logoContainer}>
          <Link href="/">
            <span style={styles.logo}>Event Live Feed</span>
          </Link>
        </div>
        
        <h1 style={styles.title}>{album.coverTitle || album.eventName}</h1>
        
        <div style={styles.instructions}>
          <p>Click and drag the page corners to flip through the album</p>
        </div>

        <div style={styles.albumFrame}>
          <div style={styles.flipbookContainer}>
            <HTMLFlipBook
              width={550}
              height={733}
              size="stretch"
              minWidth={315}
              maxWidth={1000}
              minHeight={400}
              maxHeight={1533}
              showCover={true}
              flippingTime={1000}
              usePortrait={false}
              startZIndex={100}
              maxShadowOpacity={0.5}
              showPageCorners={true}
              useMouseEvents={true}
              ref={bookRef}
            >
              {generatePages()}
            </HTMLFlipBook>
          </div>
        </div>

        <div style={styles.footer}>
          <button style={styles.backButton} onClick={() => router.push('/')}>
            Back to Home
          </button>
          <p>This album has been shared with you via Event Live Feed</p>
        </div>
      </div>
    </>
  );
};

export default SharedAlbumPage; 