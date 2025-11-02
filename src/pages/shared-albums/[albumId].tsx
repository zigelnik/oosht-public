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
  position?: string;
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
  coverImageUrl?: string; // Custom cover image URL
  designSettings: {
    color: string;
    font: string;
    layout: string;
    coverImageUrl?: string | null;
    textColor?: string;
    coverSubtitle?: string;
    coverTexture?: string;
    coverBorder?: string;
    coverShadow?: string;
  };
  title: string;
  pages?: {
    layout: string;
    backgroundColor: string;
    photos: Photo[];
    photoSizePositions?: {
      [key: string]: {
        x: number;
        y: number;
        width: number;
        height: number;
        zIndex: number;
        rotation: number;
      }
    };
  }[];
  isPubliclyShared: boolean;
}

// Wrap Page component with memo to prevent unnecessary re-renders
const Page = React.memo(React.forwardRef(({ content, backgroundColor, fontFamily }: any, ref: any) => {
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
}));

Page.displayName = 'Page';

// Add function to render photos with custom positioning and sizing
const renderCustomPositionedPhoto = (photo: Photo, page: any) => {
  // Check if we have custom positioning data for this photo
  const customPos = page.photoSizePositions && page.photoSizePositions[photo.id];
  
  if (customPos) {
    // If we have custom positioning, use it
    return (
      <div 
        style={{
          position: 'absolute',
          top: `${customPos.y}%`,
          left: `${customPos.x}%`,
          width: `${customPos.width}%`,
          height: `${customPos.height}%`,
          transform: `translate(-50%, -50%) rotate(${customPos.rotation || 0}deg)`,
          zIndex: customPos.zIndex || 1
        }}
      >
        <img
          src={photo.imageData}
          alt={`Photo with custom positioning`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
            border: '5px solid white',
            borderRadius: '2px'
          }}
        />
      </div>
    );
  }
  
  // Return null if no custom positioning is available
  return null;
};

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
        // console.log('Fetching shared album with ID:', albumId);

        // First try: Check localStorage for fallback data
        if (typeof window !== 'undefined') {
          const fallbackData = localStorage.getItem(`temp_album_${albumId}`);
          if (fallbackData) {
            try {
              // console.log('Found fallback data in localStorage');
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
                designSettings: parsedData.designSettings,
                title: parsedData.title,
                pages: parsedData.pages,
                isPubliclyShared: parsedData.isPubliclyShared
              });
              setPhotos(parsedData.photos || []);
              setUsingFallback(true);
              setLoading(false);
              return;
            } catch (e) {
              // console.error('Error parsing fallback data:', e);
            }
          }
        }

        // Try Firestore if fallback didn't work
        try {
          // console.log('Attempting to fetch from albums collection');
          // Get the album data from the albums collection directly
          const albumDoc = await getDoc(doc(db, 'albums', albumId as string));
          
          if (!albumDoc.exists()) {
            // console.error('Album not found in albums collection');
            setError('Shared album not found. The link may be invalid or the album has been removed.');
            setLoading(false);
            return;
          }

          const albumData = albumDoc.data() as Album;
          
          // Check if this album is publicly shared
          if (!albumData.isPubliclyShared) {
            // console.error('Album is not publicly shared');
            setError('This album is not available for public viewing.');
            setLoading(false);
            return;
          }
          
          // console.log('Found shared album:', albumData);
          setAlbum(albumData);

          // Fetch photos from album pages
          const fetchedPhotos: Photo[] = [];
          const photoIds = new Set<string>();
          
          // Collect all unique photo IDs from pages
          if (albumData.pages && albumData.pages.length > 0) {
            albumData.pages.forEach(page => {
              page.photos.forEach(photo => {
                photoIds.add(photo.id);
              });
            });
            
            // console.log('Found', photoIds.size, 'unique photos to fetch');
            
            // Process photo references in batches to avoid too many concurrent requests
            const batchSize = 5;
            const photoIdArray = Array.from(photoIds);
            
            for (let i = 0; i < photoIdArray.length; i += batchSize) {
              const batch = photoIdArray.slice(i, i + batchSize);
              await Promise.all(
                batch.map(async photoId => {
                  try {
                    const postDoc = await getDoc(doc(db, 'posts', photoId));
                    if (postDoc.exists()) {
                      const postData = postDoc.data();
                      fetchedPhotos.push({
                        id: photoId,
                        imageData: postData.imageData
                      });
                    } else {
                      // Post doesn't exist, add placeholder
                      // console.log('Post not found, using placeholder');
                      fetchedPhotos.push({
                        id: photoId,
                        imageData: 'https://via.placeholder.com/400x300?text=Photo+Unavailable'
                      });
                    }
                  } catch (err) {
                    // console.error(`Error fetching photo ${photoId}:`, err);
                    // Add a placeholder for the failed photo
                    fetchedPhotos.push({
                      id: photoId,
                      imageData: 'https://via.placeholder.com/400x300?text=Photo+Error'
                    });
                  }
                })
              );
            }
          } else if (albumData.photoRefs && albumData.photoRefs.length > 0) {
            // Legacy support for albums that still use photoRefs
            // console.log('Using legacy photoRefs structure');
            
            for (const photoRef of albumData.photoRefs) {
              try {
                const postDoc = await getDoc(doc(db, 'posts', photoRef.id));
                if (postDoc.exists()) {
                  const postData = postDoc.data();
                  fetchedPhotos.push({
                    id: photoRef.id,
                    imageData: postData.imageData
                  });
                } else {
                  // Post doesn't exist, add placeholder
                  fetchedPhotos.push({
                    id: photoRef.id,
                    imageData: 'https://via.placeholder.com/400x300?text=Photo+Unavailable'
                  });
                }
              } catch (err) {
                // console.error(`Error fetching photo ${photoRef.id}:`, err);
                fetchedPhotos.push({
                  id: photoRef.id,
                  imageData: 'https://via.placeholder.com/400x300?text=Photo+Error'
                });
              }
            }
          } else {
            // console.warn('No photos found in album data');
          }

          // console.log('Fetched photos:', fetchedPhotos.length);
          setPhotos(fetchedPhotos);
          setLoading(false);
        } catch (firestoreError) {
          // console.error('Error accessing Firestore:', firestoreError);
          setError('Unable to access album data. This might be due to browser restrictions or network issues.');
          setLoading(false);
        }
      } catch (err) {
        // console.error('Error fetching album:', err);
        setError('Failed to load the album. Please check the URL and try again.');
        setLoading(false);
      }
    };

    fetchAlbum();
  }, [albumId]);

  // Generate pages for the flip book
  const generatePages = () => {
    const pages: React.ReactElement[] = [];
    
    // Check if we have album data
    if (!album) return pages;
    
    // Cover page
    pages.push(
      <Page
        key="cover"
        number={0}
        backgroundColor={album.designSettings?.color || album.backgroundColor || '#ffffff'}
        fontFamily={album.designSettings?.font || album.fontFamily || 'Arial'}
        content={
          <div 
            style={{ 
              textAlign: 'center',
              width: '100%',
              height: '100%',
              padding: '20px', 
              background: (album.designSettings?.coverImageUrl || album.coverImageUrl)
                ? `url(${album.designSettings?.coverImageUrl || album.coverImageUrl}) center/cover no-repeat`
                : album.designSettings?.coverTexture || album.coverTexture 
                  ? album.designSettings?.coverTexture || album.coverTexture
                  : `linear-gradient(45deg, ${album.designSettings?.color || album.backgroundColor || '#ffffff'}, ${album.designSettings?.color || album.backgroundColor || '#ffffff'})`,
              border: album.designSettings?.coverBorder || album.coverBorder || 'none',
              borderRadius: '5px',
              boxShadow: album.designSettings?.coverShadow || album.coverShadow || 'none',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            {/* Title and subtitle with optional semi-transparent background */}
            <div style={{
              padding: '15px',
              borderRadius: '5px',
              backgroundColor: (album.designSettings?.coverImageUrl || album.coverImageUrl) ? 'rgba(255, 255, 255, 0.7)' : 'transparent',
              backdropFilter: (album.designSettings?.coverImageUrl || album.coverImageUrl) ? 'blur(5px)' : 'none',
            }}>
              <h1 style={{ 
                fontSize: '32px', 
                marginBottom: '20px',
                color: album.designSettings?.textColor || '#333',
                textShadow: '1px 1px 2px rgba(0,0,0,0.1)',
                fontFamily: album.designSettings?.font || album.fontFamily || 'Arial, sans-serif'
              }}>
                {album.title}
              </h1>
              <p style={{ 
                fontSize: '16px',
                fontStyle: 'italic',
                color: album.designSettings?.textColor || '#555',
                fontFamily: album.designSettings?.font || album.fontFamily || 'Arial, sans-serif'
              }}>
                {album.designSettings?.coverSubtitle || `Created for ${album.eventName}`}
              </p>
              <div style={{
                marginTop: '30px',
                fontSize: '14px',
                color: album.designSettings?.textColor ? `${album.designSettings.textColor}99` : '#777',
                fontStyle: 'italic',
                fontFamily: album.designSettings?.font || album.fontFamily || 'Arial, sans-serif'
              }}>
                flip page to view album
              </div>
            </div>
          </div>
        }
      />
    );

    // Generate pages from album pages data
    if (album.pages && album.pages.length > 0) {
      // console.log('Found album.pages structure with', album.pages.length, 'pages');
      album.pages.forEach((page, pageIndex) => {
        // Get page properties
        const layout = page.layout || album.designSettings?.layout || 'singleFullPage';
        const pageBackgroundColor = page.backgroundColor || album.designSettings?.color || album.backgroundColor || '#ffffff';
        
        // Find photos for this page
        const photosForPage = page.photos.map(pagePhoto => {
          // Find the photo data in the photos array
          const photo = photos.find(p => p.id === pagePhoto.id);
          if (photo) {
            return {
              id: photo.id,
              imageData: photo.imageData,
              position: pagePhoto.position || 'center'
            };
          }
          return null;
        }).filter(photo => photo !== null) as Photo[];
        
        // Function to find a photo by position
        const getPhotoByPosition = (position: string) => {
          return photosForPage.find(photo => photo.position === position);
        };
        
        // Generate page content based on layout
        let pageContent;
        
        // Check for custom positioning first (photoSizePositions)
        if (page.photoSizePositions && Object.keys(page.photoSizePositions).length > 0) {
          // Page has custom positioning data
          pageContent = (
            <div style={{ 
              width: '100%', 
              height: '100%', 
              position: 'relative',
              padding: '10px'
            }}>
              {photosForPage.map(photo => (
                photo && page.photoSizePositions && page.photoSizePositions[photo.id] ? (
                  <div 
                    key={photo.id}
                    style={{
                      position: 'absolute',
                      top: `${page.photoSizePositions[photo.id].y}%`,
                      left: `${page.photoSizePositions[photo.id].x}%`,
                      width: `${page.photoSizePositions[photo.id].width}%`,
                      height: `${page.photoSizePositions[photo.id].height}%`,
                      transform: `translate(-50%, -50%) rotate(${page.photoSizePositions[photo.id].rotation || 0}deg)`,
                      zIndex: page.photoSizePositions[photo.id].zIndex || 1
                    }}
                  >
                    <img
                      src={photo.imageData}
                      alt={`Custom positioned photo`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                        border: '5px solid white',
                        borderRadius: '2px'
                      }}
                    />
                  </div>
                ) : null
              ))}
              
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '0',
                right: '0',
                textAlign: 'center',
                color: '#555',
                fontSize: '14px'
              }}>
                Page {pageIndex + 1}
              </div>
            </div>
          );
        } else {
          // Use standard layout rendering
          switch(layout) {
            case 'twoPerPage':
              // Find photos with positions photo1/left and photo2/right
              const leftPhoto = photosForPage.find(photo => 
                photo.position === 'left' || photo.position === 'photo1'
              );
              const rightPhoto = photosForPage.find(photo => 
                photo.position === 'right' || photo.position === 'photo2'
              );
              
              pageContent = (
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
                    {leftPhoto && (
                      <img
                        src={leftPhoto.imageData}
                        alt={`Album photo - left`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                          border: '8px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Right photo */}
                  <div style={{ 
                    width: '48%', 
                    height: '85%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {rightPhoto && (
                      <img
                        src={rightPhoto.imageData}
                        alt={`Album photo - right`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                          border: '8px solid white',
                        }}
                      />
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
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'threePerPage':
              // Find photos with positions photo1/main, photo2/topRight, photo3/bottomRight
              const mainPhoto = photosForPage.find(photo => 
                photo.position === 'main' || photo.position === 'photo1'
              );
              const smallPhoto1 = photosForPage.find(photo => 
                photo.position === 'topRight' || photo.position === 'photo2'
              );
              const smallPhoto2 = photosForPage.find(photo => 
                photo.position === 'bottomRight' || photo.position === 'photo3'
              );
              
              pageContent = (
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
                    padding: '5px'
                  }}>
                    {mainPhoto && (
                      <img
                        src={mainPhoto.imageData}
                        alt={`Album photo - main`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                          border: '8px solid white',
                        }}
                      />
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
                    <div style={{ 
                      height: '48%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {smallPhoto1 && (
                        <img
                          src={smallPhoto1.imageData}
                          alt={`Album photo - top right`}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            objectFit: 'contain',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                            border: '5px solid white',
                          }}
                        />
                      )}
                    </div>
                    
                    {/* Bottom small photo */}
                    <div style={{ 
                      height: '48%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {smallPhoto2 && (
                        <img
                          src={smallPhoto2.imageData}
                          alt={`Album photo - bottom right`}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            objectFit: 'contain',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                            border: '5px solid white',
                          }}
                        />
                      )}
                    </div>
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
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'fourGrid':
              // Find photos with positions photo1-4
              const topLeft = photosForPage.find(photo => 
                photo.position === 'topLeft' || photo.position === 'photo1'
              );
              const topRight = photosForPage.find(photo => 
                photo.position === 'topRight' || photo.position === 'photo2'
              );
              const bottomLeft = photosForPage.find(photo => 
                photo.position === 'bottomLeft' || photo.position === 'photo3'
              );
              const bottomRight = photosForPage.find(photo => 
                photo.position === 'bottomRight' || photo.position === 'photo4'
              );
              
              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: '1fr 1fr',
                  gap: '10px'
                }}>
                  {/* Top left */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {topLeft && (
                      <img
                        src={topLeft.imageData}
                        alt={`Album photo - top left`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Top right */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {topRight && (
                      <img
                        src={topRight.imageData}
                        alt={`Album photo - top right`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Bottom left */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {bottomLeft && (
                      <img
                        src={bottomLeft.imageData}
                        alt={`Album photo - bottom left`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Bottom right */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {bottomRight && (
                      <img
                        src={bottomRight.imageData}
                        alt={`Album photo - bottom right`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '5px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#555',
                    fontSize: '14px'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'photoStrip':
              // Find photos for vertical arrangement
              const strip1 = photosForPage.find(photo => 
                photo.position === 'photo1'
              );
              const strip2 = photosForPage.find(photo => 
                photo.position === 'photo2'
              );
              const strip3 = photosForPage.find(photo => 
                photo.position === 'photo3'
              );
              
              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '15px',
                  position: 'relative'
                }}>
                  {/* Top photo */}
                  <div style={{ 
                    height: '30%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '10px'
                  }}>
                    {strip1 && (
                      <img
                        src={strip1.imageData}
                        alt={`Album photo - top`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Middle photo */}
                  <div style={{ 
                    height: '30%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '10px 0'
                  }}>
                    {strip2 && (
                      <img
                        src={strip2.imageData}
                        alt={`Album photo - middle`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  {/* Bottom photo */}
                  <div style={{ 
                    height: '30%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '10px'
                  }}>
                    {strip3 && (
                      <img
                        src={strip3.imageData}
                        alt={`Album photo - bottom`}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '5px solid white',
                        }}
                      />
                    )}
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '5px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#555',
                    fontSize: '14px'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'polaroidScatter':
              // Find photos for polaroid scatter
              const polaroid1 = photosForPage.find(photo => 
                photo.position === 'photo1'
              );
              const polaroid2 = photosForPage.find(photo => 
                photo.position === 'photo2'
              );
              const polaroid3 = photosForPage.find(photo => 
                photo.position === 'photo3'
              );
              const polaroid4 = photosForPage.find(photo => 
                photo.position === 'photo4'
              );
              
              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '15px'
                }}>
                  {/* Top left photo */}
                  {polaroid1 && (
                    <div style={{ 
                      position: 'absolute',
                      top: '15px',
                      left: '15px',
                      width: '45%',
                      height: '40%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-5deg)',
                      zIndex: 2
                    }}>
                      <img
                        src={polaroid1.imageData}
                        alt={`Album photo - polaroid 1`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '10px solid white',
                        }}
                      />
                    </div>
                  )}
                  
                  {/* Top right photo */}
                  {polaroid2 && (
                    <div style={{ 
                      position: 'absolute',
                      top: '25px',
                      right: '15px',
                      width: '48%',
                      height: '45%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(3deg)',
                      zIndex: 1
                    }}>
                      <img
                        src={polaroid2.imageData}
                        alt={`Album photo - polaroid 2`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '10px solid white',
                        }}
                      />
                    </div>
                  )}
                  
                  {/* Bottom left photo */}
                  {polaroid3 && (
                    <div style={{ 
                      position: 'absolute',
                      bottom: '25px',
                      left: '20px',
                      width: '40%',
                      height: '35%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(2deg)',
                      zIndex: 2
                    }}>
                      <img
                        src={polaroid3.imageData}
                        alt={`Album photo - polaroid 3`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '10px solid white',
                        }}
                      />
                    </div>
                  )}
                  
                  {/* Bottom right photo */}
                  {polaroid4 && (
                    <div style={{ 
                      position: 'absolute',
                      bottom: '15px',
                      right: '15px',
                      width: '50%',
                      height: '38%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-3deg)',
                      zIndex: 1
                    }}>
                      <img
                        src={polaroid4.imageData}
                        alt={`Album photo - polaroid 4`}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                          border: '10px solid white',
                        }}
                      />
                    </div>
                  )}
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: '#777',
                    fontSize: '14px',
                    zIndex: 3
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'singleFullPage':
            default:
              // Default to single photo per page
              const photo = photosForPage[0];
              
              // Check for custom positioning first
              const customPositionedPhoto = photo && renderCustomPositionedPhoto(photo, page);
              
              pageContent = (
                <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                  {customPositionedPhoto || (photo && (
                    <img
                      src={photo.imageData}
                      alt={`Album photo`}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '85%',
                        objectFit: 'contain',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                        border: '10px solid white',
                      }}
                    />
                  ))}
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
                    Page {pageIndex + 1} of {album.pages?.length || 0}
                  </div>
                </div>
              );
          }
        }
        
        // Add the page to the flipbook
        pages.push(
          <Page
            key={`page-${pageIndex}`}
            number={pageIndex + 1}
            backgroundColor={pageBackgroundColor}
            fontFamily={album.designSettings?.font || album.fontFamily || 'Arial'}
            content={pageContent}
          />
        );
      });
    } else if (photos.length > 0) {
      // Fallback to simple layout if no pages data
      // Generate pages with default layout if there are photos but no pages
      
      // ... existing fallback code ...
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