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
  layout?: string; // Add layout property for different photo arrangements
  coverTexture?: string; // For the cover texture/background
  coverBorder?: string;  // For the cover border style
  coverShadow?: string;  // For the cover shadow effect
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
        console.log('Fetching shared album with ID:', albumId);

        // First try: Check localStorage for fallback data
        if (typeof window !== 'undefined') {
          const fallbackData = localStorage.getItem(`temp_album_${albumId}`);
          if (fallbackData) {
            try {
              console.log('Found fallback data in localStorage');
              const parsedData = JSON.parse(fallbackData);
              setAlbum({
                eventId: parsedData.eventId,
                style: parsedData.style,
                backgroundColor: parsedData.backgroundColor,
                fontFamily: parsedData.fontFamily,
                coverTitle: parsedData.coverTitle,
                eventName: parsedData.eventName,
                createdAt: parsedData.createdAt,
                layout: parsedData.layout,
                coverTexture: parsedData.coverTexture,
                coverBorder: parsedData.coverBorder,
                coverShadow: parsedData.coverShadow,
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
          console.log('Attempting to fetch from public_albums collection');
          // Get the album data from public_albums collection
          const albumDoc = await getDoc(doc(db, 'public_albums', albumId as string));
          
          if (!albumDoc.exists()) {
            console.error('Album not found in public_albums collection');
            setError('Shared album not found. The link may be invalid or the album has been removed.');
            setLoading(false);
            return;
          }

          const albumData = albumDoc.data() as Album;
          console.log('Found album:', albumData);
          setAlbum(albumData);

          // Fetch photos based on photoRefs
          const fetchedPhotos: Photo[] = [];
          
          // Debug info
          console.log('PhotoRefs:', albumData.photoRefs || []);
          
          // Process each photo reference
          if (albumData.photoRefs && albumData.photoRefs.length > 0) {
            for (const photoRef of albumData.photoRefs) {
              console.log('Processing photo ref:', photoRef);
              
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
                    console.log('Post not found, using placeholder');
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
          } else {
            console.warn('No photoRefs found in album data');
          }

          console.log('Fetched photos:', fetchedPhotos.length);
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
        setError('Failed to load the album. Please check the URL and try again.');
        setLoading(false);
      }
    };

    fetchAlbum();
  }, [albumId]);

  // Generate pages for the flip book
  const generatePages = () => {
    if (!album) return [];

    const pages = [];
    
    // Get the cover style properties
    const coverBackground = album.coverTexture || `linear-gradient(45deg, ${album.backgroundColor}, ${album.backgroundColor})`;
    const coverBorder = album.coverBorder || '1px solid #ddd';
    const coverShadow = album.coverShadow || '0 4px 8px rgba(0,0,0,0.1)';
    
    // Cover page
    pages.push(
      <Page
        key="cover"
        backgroundColor={album.backgroundColor}
        fontFamily={album.fontFamily}
        content={
          <div 
            style={{ 
              textAlign: 'center',
              width: '100%',
              height: '100%',
              padding: '20px', 
              background: coverBackground,
              border: coverBorder,
              borderRadius: '5px',
              boxShadow: coverShadow,
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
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
    
    // Get layout style - default to singleFullPage if not specified
    const layoutStyle = album.layout || 'singleFullPage';
    
    // Generate pages based on layout
    switch(layoutStyle) {
      case 'twoPerPage':
        // Two photos side by side on each page
        for (let i = 0; i < photos.length; i += 2) {
          const leftPhoto = photos[i];
          const rightPhoto = i + 1 < photos.length ? photos[i + 1] : null;
          
          pages.push(
            <Page
              key={`duo-page-${i}`}
              backgroundColor={album.backgroundColor}
              fontFamily={album.fontFamily}
              content={
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex', 
                  justifyContent: 'space-between',
                  padding: '10px',
                  position: 'relative'
                }}>
                  {/* Left photo */}
                  <div style={{ 
                    width: '48%', 
                    height: '85%', 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <img
                      src={leftPhoto.imageData}
                      alt={`Album photo ${i + 1}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                        border: '8px solid white',
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                      }}
                    />
                    {leftPhoto.isUploaded && (
                      <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '25%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'white',
                        padding: '8px 12px',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}>
                        Photo unavailable
                      </div>
                    )}
                  </div>
                  
                  {/* Right photo (if exists) */}
                  {rightPhoto && (
                    <div style={{ 
                      width: '48%', 
                      height: '85%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <img
                        src={rightPhoto.imageData}
                        alt={`Album photo ${i + 2}`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                          border: '8px solid white',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                        }}
                      />
                      {rightPhoto.isUploaded && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          right: '25%',
                          transform: 'translate(50%, -50%)',
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          color: 'white',
                          padding: '8px 12px',
                          borderRadius: '4px',
                          fontSize: '12px'
                        }}>
                          Photo unavailable
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#555',
                    fontSize: '14px'
                  }}>
                    Page {Math.floor(i / 2) + 1}
                  </div>
                </div>
              }
            />
          );
        }
        break;
        
      case 'threePerPage':
        // One large photo with two smaller ones
        for (let i = 0; i < photos.length; i += 3) {
          const mainPhoto = photos[i];
          const smallPhoto1 = i + 1 < photos.length ? photos[i + 1] : null;
          const smallPhoto2 = i + 2 < photos.length ? photos[i + 2] : null;
          
          pages.push(
            <Page
              key={`trio-page-${i}`}
              backgroundColor={album.backgroundColor}
              fontFamily={album.fontFamily}
              content={
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex',
                  position: 'relative',
                  padding: '10px'
                }}>
                  {/* Main photo (left) */}
                  <div style={{ 
                    width: '60%', 
                    height: '85%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '5px',
                    position: 'relative'
                  }}>
                    <img
                      src={mainPhoto.imageData}
                      alt={`Album photo ${i + 1}`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                        border: '8px solid white',
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                      }}
                    />
                    {mainPhoto.isUploaded && (
                      <div style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'white',
                        padding: '8px 12px',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}>
                        Photo unavailable
                      </div>
                    )}
                  </div>
                  
                  {/* Right column with two smaller photos */}
                  <div style={{ 
                    width: '40%', 
                    height: '85%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: '5px'
                  }}>
                    {/* Top small photo */}
                    {smallPhoto1 && (
                      <div style={{ 
                        height: '48%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative'
                      }}>
                        <img
                          src={smallPhoto1.imageData}
                          alt={`Album photo ${i + 2}`}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            objectFit: 'contain',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                            border: '5px solid white',
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                          }}
                        />
                        {smallPhoto1.isUploaded && (
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            backgroundColor: 'rgba(0,0,0,0.7)',
                            color: 'white',
                            padding: '6px 10px',
                            borderRadius: '4px',
                            fontSize: '10px'
                          }}>
                            Photo unavailable
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Bottom small photo */}
                    {smallPhoto2 && (
                      <div style={{ 
                        height: '48%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative'
                      }}>
                        <img
                          src={smallPhoto2.imageData}
                          alt={`Album photo ${i + 3}`}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            objectFit: 'contain',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                            border: '5px solid white',
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                          }}
                        />
                        {smallPhoto2.isUploaded && (
                          <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            backgroundColor: 'rgba(0,0,0,0.7)',
                            color: 'white',
                            padding: '6px 10px',
                            borderRadius: '4px',
                            fontSize: '10px'
                          }}>
                            Photo unavailable
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#555',
                    fontSize: '14px'
                  }}>
                    Page {Math.floor(i / 3) + 1}
                  </div>
                </div>
              }
            />
          );
        }
        break;
        
      case 'collage':
        // Collage style with 4 photos per page in a dynamic arrangement
        for (let i = 0; i < photos.length; i += 4) {
          const photo1 = photos[i];
          const photo2 = i + 1 < photos.length ? photos[i + 1] : null;
          const photo3 = i + 2 < photos.length ? photos[i + 2] : null;
          const photo4 = i + 3 < photos.length ? photos[i + 3] : null;
          
          pages.push(
            <Page
              key={`collage-page-${i}`}
              backgroundColor={album.backgroundColor}
              fontFamily={album.fontFamily}
              content={
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '15px'
                }}>
                  {/* Top left photo */}
                  {photo1 && (
                    <div style={{ 
                      position: 'absolute',
                      top: '15px',
                      left: '15px',
                      width: '45%',
                      height: '40%'
                    }}>
                      <img
                        src={photo1.imageData}
                        alt={`Album photo ${i + 1}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                          transform: 'rotate(-2deg)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                        }}
                      />
                      {photo1.isUploaded && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%) rotate(2deg)',
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          color: 'white',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          fontSize: '10px'
                        }}>
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Top right photo */}
                  {photo2 && (
                    <div style={{ 
                      position: 'absolute',
                      top: '25px',
                      right: '15px',
                      width: '48%',
                      height: '45%'
                    }}>
                      <img
                        src={photo2.imageData}
                        alt={`Album photo ${i + 2}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                          transform: 'rotate(1deg)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                        }}
                      />
                      {photo2.isUploaded && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%) rotate(-1deg)',
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          color: 'white',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          fontSize: '10px'
                        }}>
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Bottom left photo */}
                  {photo3 && (
                    <div style={{ 
                      position: 'absolute',
                      bottom: '25px',
                      left: '20px',
                      width: '40%',
                      height: '35%'
                    }}>
                      <img
                        src={photo3.imageData}
                        alt={`Album photo ${i + 3}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                          transform: 'rotate(2deg)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                        }}
                      />
                      {photo3.isUploaded && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%) rotate(-2deg)',
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          color: 'white',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          fontSize: '10px'
                        }}>
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Bottom right photo */}
                  {photo4 && (
                    <div style={{ 
                      position: 'absolute',
                      bottom: '15px',
                      right: '15px',
                      width: '50%',
                      height: '38%'
                    }}>
                      <img
                        src={photo4.imageData}
                        alt={`Album photo ${i + 4}`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                          transform: 'rotate(-1deg)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Image+Load+Error';
                        }}
                      />
                      {photo4.isUploaded && (
                        <div style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%) rotate(1deg)',
                          backgroundColor: 'rgba(0,0,0,0.7)',
                          color: 'white',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          fontSize: '10px'
                        }}>
                          Unavailable
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#777',
                    fontSize: '14px'
                  }}>
                    Page {Math.floor(i / 4) + 1}
                  </div>
                </div>
              }
            />
          );
        }
        break;
        
      case 'singleFullPage':
      default:
        // Default: One photo per page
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
    }
    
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