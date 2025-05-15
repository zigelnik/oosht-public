import React, { useRef } from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';
import dynamic from 'next/dynamic';

// Dynamically import HTMLFlipBook with no SSR
const HTMLFlipBook = dynamic(
  () => import('react-pageflip').then((mod) => mod.default),
  { ssr: false }
);

interface AlbumPreviewProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
}

interface PageProps {
  number: number;
  content: React.ReactNode;
  backgroundColor: string;
  fontFamily: string;
}

// Page component for the flip book
const Page: React.FC<PageProps> = React.forwardRef(({ content, backgroundColor, fontFamily, number }, ref: any) => {
  // Determine if this is the cover page
  const isCover = number === 0;
  
  return (
    <div
      ref={ref}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: backgroundColor,
        fontFamily: fontFamily,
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

const AlbumPreview: React.FC<AlbumPreviewProps> = ({ albumSettings, events }) => {
  const bookRef = useRef<any>(null);

  // Find the event name
  const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';

  // Generate pages for the flip book
  const generatePages = () => {
    const pages = [];
    
    // Find the event name
    const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';
    
    // Get the selected style properties for the cover
    const coverBackground = albumSettings.coverTexture || `linear-gradient(45deg, ${albumSettings.backgroundColor}, ${albumSettings.backgroundColor})`;
    const coverBorder = albumSettings.coverBorder || '1px solid #ddd';
    const coverShadow = albumSettings.coverShadow || '0 4px 8px rgba(0,0,0,0.1)';
    
    // Cover page
    pages.push(
      <Page
        key="cover"
        number={0}
        backgroundColor={albumSettings.backgroundColor}
        fontFamily={albumSettings.fontFamily}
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
              {albumSettings.coverTitle || eventName}
            </h1>
            <p style={{ 
              fontSize: '16px',
              fontStyle: 'italic',
              color: '#555'
            }}>
              Created on {new Date().toLocaleDateString()}
            </p>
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

    // Generate photo pages based on selected layout
    const photos = [...albumSettings.photos];
    
    switch(albumSettings.layout) {
      case 'twoPerPage':
        // Two photos side by side on each page
        for (let i = 0; i < photos.length; i += 2) {
          const leftPhoto = photos[i];
          const rightPhoto = i + 1 < photos.length ? photos[i + 1] : null;
          
          pages.push(
            <Page
              key={`duo-page-${i}`}
              number={Math.floor(i / 2) + 1}
              backgroundColor={albumSettings.backgroundColor}
              fontFamily={albumSettings.fontFamily}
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
                    />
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
                      />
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
              number={Math.floor(i / 3) + 1}
              backgroundColor={albumSettings.backgroundColor}
              fontFamily={albumSettings.fontFamily}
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
                    padding: '5px'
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
                    />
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
                        justifyContent: 'center'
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
                        />
                      </div>
                    )}
                    
                    {/* Bottom small photo */}
                    {smallPhoto2 && (
                      <div style={{ 
                        height: '48%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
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
                        />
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
              number={Math.floor(i / 4) + 1}
              backgroundColor={albumSettings.backgroundColor}
              fontFamily={albumSettings.fontFamily}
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
                      />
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
                      />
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
                      />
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
        
      default:
        // Fallback to singleFullPage layout
        photos.forEach((photo, index) => {
          pages.push(
            <Page
              key={`photo-${photo.id}`}
              number={index + 1}
              backgroundColor={albumSettings.backgroundColor}
              fontFamily={albumSettings.fontFamily}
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
                  />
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
                    Page {index + 1} of {albumSettings.photos.length}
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
      marginBottom: '30px'
    },
    header: {
      marginBottom: '20px'
    },
    flipbookContainer: {
      margin: '0 auto',
      marginBottom: '30px',
      borderRadius: '10px',
      boxShadow: '0 10px 60px rgba(0,0,0,0.1), 0 0 10px rgba(0,0,0,0.1) inset',
      overflow: 'hidden',
      padding: '20px',
      background: '#f5f5f5'
    },
    pageCorner: {
      position: 'absolute' as const,
      top: '10px',
      right: '10px',
      width: '30px',
      height: '30px',
      borderTop: '10px solid #f0f0f0',
      borderRight: '10px solid #ccc',
      transform: 'rotate(-15deg)',
      pointerEvents: 'none' as const
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '40px',
      backgroundColor: '#f9f9f9',
      borderRadius: '8px',
      color: '#666'
    },
    instructions: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '20px',
      textAlign: 'center' as const
    },
    albumFrame: {
      background: 'linear-gradient(to bottom, #f0f0f0, #ddd)',
      borderRadius: '10px',
      padding: '15px',
      boxShadow: '0 0 30px rgba(0,0,0,0.15) inset, 0 5px 10px rgba(0,0,0,0.1)',
      border: '1px solid #ccc',
      marginBottom: '30px'
    },
    previewNote: {
      textAlign: 'center' as const,
      fontSize: '14px',
      color: '#666',
      padding: '15px',
      backgroundColor: '#f8f8f8',
      borderRadius: '5px',
      marginTop: '20px',
      border: '1px solid #eee'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Album Preview</h3>
        <p>Preview your album before finalizing.</p>
      </div>

      {albumSettings.photos.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No photos added yet. Go back to add photos to your album.</p>
        </div>
      ) : (
        <>
          <div style={styles.instructions}>
            <p>Click and drag the page corners to flip through your album.</p>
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
          
          <div style={styles.previewNote}>
            <p>After saving your album, you'll be able to download it as PDF or generate a shareable link from the album details page.</p>
          </div>
        </>
      )}
    </div>
  );
};

export default AlbumPreview; 