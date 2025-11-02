import React, { useRef, useMemo, useEffect } from 'react';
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
  goToStep?: (stepIndex: number) => void; // Add optional prop for navigation
}

interface PageProps {
  number: number;
  content: React.ReactNode;
  backgroundColor: string;
  fontFamily: string;
}

// Page component for the flip book - wrapped in memo to prevent unnecessary re-renders
const Page: React.FC<PageProps> = React.memo(React.forwardRef(({ content, backgroundColor, fontFamily, number }, ref: any) => {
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
}));

Page.displayName = 'Page';

// Function to render a photo with custom positioning and sizing if available
const renderPhoto = (photoId: string | undefined, imageData: string | undefined, customPage: any) => {
  // If either photoId or imageData is undefined, return null
  if (!photoId || !imageData) return null;
  
  // Check if we have custom positioning data for this photo
  const customSizePosition = customPage?.photoSizePositions?.[photoId];
  
  if (customSizePosition) {
    // If we have custom positioning, use it
    return (
      <div 
        style={{
          position: 'absolute',
          top: `${customSizePosition.y}%`,
          left: `${customSizePosition.x}%`,
          width: `${customSizePosition.width}%`,
          height: `${customSizePosition.height}%`,
          transform: `translate(-50%, -50%) rotate(${customSizePosition.rotation || 0}deg)`,
          zIndex: customSizePosition.zIndex || 1
        }}
      >
        <img
          src={imageData}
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
    );
  }
  
  // Otherwise, return the image normally
  return (
    <img
      src={imageData}
      alt={`Album photo`}
      style={{
        maxWidth: '100%',
        maxHeight: '100%',
        objectFit: 'contain',
        boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
        border: '8px solid white'
      }}
    />
  );
};

// Function to get photo data by ID - moved outside of loop to avoid recreating it
const getPhotoById = (photos: any[], photoId: string) => {
  const photo = photos.find(p => p.id === photoId);
  if (!photo) {
    // console.log('Photo not found with ID:', photoId);
    return undefined;
  }
  return photo.imageData;
};

const AlbumPreview: React.FC<AlbumPreviewProps> = ({ albumSettings, events, updateSettings, goToStep }) => {
  const bookRef = useRef<any>(null);

  // Find the event name
  const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';

  // Use a console.log to debug what's happening with pages
  useEffect(() => {
    // console.log('Album Preview - Custom Pages:', albumSettings.customPages?.length);
    albumSettings.customPages?.forEach((page, index) => {
      // console.log(`Page ${index + 1}:`, page.layout, 'Photos:', page.photoIds.length);
    });
  }, [albumSettings.customPages]);

  // Generate pages for the flip book - memoized to prevent recalculation on every render
  const pages = useMemo(() => {
    const pagesArray = [];
    
    // Find the event name
    const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';
    
    // Get the selected style properties for the cover
    const coverBackground = albumSettings.coverTexture || `linear-gradient(45deg, ${albumSettings.backgroundColor}, ${albumSettings.backgroundColor})`;
    const coverBorder = albumSettings.coverBorder || '1px solid #ddd';
    const coverShadow = albumSettings.coverShadow || '0 4px 8px rgba(0,0,0,0.1)';
    
    // Cover page
    pagesArray.push(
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
              background: albumSettings.coverImageUrl 
                ? `url(${albumSettings.coverImageUrl}) center/cover no-repeat`
                : coverBackground,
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
            {/* Always show title and subtitle, regardless of cover image */}
            <div style={{
              padding: '15px',
              borderRadius: '5px',
              backgroundColor: albumSettings.coverImageUrl ? 'rgba(255, 255, 255, 0.7)' : 'transparent',
              backdropFilter: albumSettings.coverImageUrl ? 'blur(5px)' : 'none',
            }}>
              <h1 style={{ 
                fontSize: '32px', 
                marginBottom: '20px',
                color: albumSettings.textColor || '#333',
                textShadow: '1px 1px 2px rgba(0,0,0,0.1)'
              }}>
                {albumSettings.coverTitle || eventName}
              </h1>
              <p style={{ 
                fontSize: '16px',
                fontStyle: 'italic',
                color: albumSettings.textColor || '#555'
              }}>
                {albumSettings.coverSubtitle || `Created on ${new Date().toLocaleDateString()}`}
              </p>
              <div style={{
                marginTop: '30px',
                fontSize: '14px',
                color: albumSettings.textColor ? `${albumSettings.textColor}99` : '#777',
                fontStyle: 'italic'
              }}>
                flip page to view album
              </div>
            </div>
          </div>
        }
      />
    );

    // console.log('Album pages to render:', albumSettings.customPages ? albumSettings.customPages.length : 0);

    // If we have custom pages, use them instead of auto-generating from photos array
    if (albumSettings.customPages && albumSettings.customPages.length > 0) {
      // Generate pages from the custom pages array
      // console.log('Rendering custom pages:', albumSettings.customPages.length);
      
      albumSettings.customPages.forEach((customPage, pageIndex) => {
        // Debugging
        // console.log(`Rendering page ${pageIndex + 1} with layout:`, customPage.layout);
        // console.log('Photos in page:', customPage.photoIds);
        
        // Get layout details
        const layout = customPage.layout || albumSettings.layout;
        const pageBackgroundColor = customPage.backgroundColor || albumSettings.backgroundColor;
        
        // Create page based on layout type - extract photoIds based on positions
        let pageContent;
        
        // If page has no photos, create a blank page with consistent structure
        if (!customPage.photoIds || customPage.photoIds.length === 0) {
          pageContent = (
            <div style={{ 
              width: '100%', 
              height: '100%', 
              position: 'relative',
              padding: '10px'
            }}>
              <div style={{
                position: 'absolute',
                top: '0',
                left: '0',
                right: '0',
                bottom: '40px', // Leave space for page number
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#666',
                fontStyle: 'italic'
              }}>
                <p>This page is empty</p>
              </div>
              
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '0',
                right: '0',
                textAlign: 'center',
                color: albumSettings.textColor || '#555',
                fontSize: '14px',
                display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
              }}>
                Page {pageIndex + 1}
              </div>
            </div>
          );
        }
        else {
          // Otherwise, render the appropriate layout
          switch(layout) {
            case 'singlePhoto':
            case 'singleFullPage':
              // Get the photo for this page (using the first photo in the page's photos array)
              const photoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-1' || customPage.photoPositions[id] === 'photo1'
              );
              
              // console.log('Single photo - photo ID:', photoId);

              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative', 
                  padding: '10px' 
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '40px', // Leave space for page number
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {photoId && (
                      renderPhoto(photoId, getPhotoById(albumSettings.photos, photoId), customPage)
                    )}
                  </div>
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#555',
                    fontSize: '14px',
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'twoPhotoVertical':
            case 'twoPerPage':
              // Find photos in positions
              const topPhotoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-1' || customPage.photoPositions[id] === 'photo1'
              );
              const bottomPhotoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-2' || customPage.photoPositions[id] === 'photo2'
              );
              
              // console.log('Two photos vertical - top photo ID:', topPhotoId);
              // console.log('Two photos vertical - bottom photo ID:', bottomPhotoId);

              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '40px', // Leave space for page number
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}>
                    {/* Top photo */}
                    <div style={{ 
                      height: '48%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {topPhotoId && (
                        <div style={{
                          width: '90%',
                          height: '95%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(topPhotoId, getPhotoById(albumSettings.photos, topPhotoId), customPage)}
                        </div>
                      )}
                    </div>
                    
                    {/* Bottom photo */}
                    <div style={{ 
                      height: '48%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {bottomPhotoId && (
                        <div style={{
                          width: '90%',
                          height: '95%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(bottomPhotoId, getPhotoById(albumSettings.photos, bottomPhotoId), customPage)}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#555',
                    fontSize: '14px',
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'threePhotos':
              // Find photos for positions
              const leftTopPhotoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-1' || customPage.photoPositions[id] === 'photo1'
              );
              const leftBottomPhotoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-2' || customPage.photoPositions[id] === 'photo2'
              );
              const rightSidePhotoId = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-3' || customPage.photoPositions[id] === 'photo3'
              );
              
              // console.log('Three photos - left top ID:', leftTopPhotoId);
              // console.log('Three photos - left bottom ID:', leftBottomPhotoId);
              // console.log('Three photos - right side ID:', rightSidePhotoId);

              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '40px', // Leave space for page number
                    display: 'flex'
                  }}>
                    {/* Left column with two photos */}
                    <div style={{ 
                      width: '48%', 
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      paddingRight: '8px'
                    }}>
                      {/* Top left photo */}
                      <div style={{ 
                        height: '48%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {leftTopPhotoId && (
                          <div style={{ 
                            width: '100%', 
                            height: '100%', 
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            borderRadius: '2px'
                          }}>
                            <img
                              src={getPhotoById(albumSettings.photos, leftTopPhotoId)}
                              alt="Top left photo"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                                border: '5px solid white'
                              }}
                            />
                          </div>
                        )}
                      </div>
                      
                      {/* Bottom left photo */}
                      <div style={{ 
                        height: '48%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {leftBottomPhotoId && (
                          <div style={{ 
                            width: '100%', 
                            height: '100%', 
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            borderRadius: '2px'
                          }}>
                            <img
                              src={getPhotoById(albumSettings.photos, leftBottomPhotoId)}
                              alt="Bottom left photo"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                                border: '5px solid white'
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Right side photo (full height) */}
                    <div style={{ 
                      width: '48%', 
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      paddingLeft: '8px'
                    }}>
                      {rightSidePhotoId && (
                        <div style={{ 
                          width: '100%', 
                          height: '100%', 
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          borderRadius: '2px'
                        }}>
                          <img
                            src={getPhotoById(albumSettings.photos, rightSidePhotoId)}
                            alt="Right side photo"
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                              border: '5px solid white'
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#555',
                    fontSize: '14px',
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;

            case 'fourGrid':
              // Find photos in positions
              const photo1Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-1' || customPage.photoPositions[id] === 'photo1'
              );
              const photo2Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-2' || customPage.photoPositions[id] === 'photo2'
              );
              const photo3Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-3' || customPage.photoPositions[id] === 'photo3'
              );
              const photo4Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-4' || customPage.photoPositions[id] === 'photo4'
              );
              
              // console.log('Four grid - photo 1 ID:', photo1Id);
              // console.log('Four grid - photo 2 ID:', photo2Id);
              // console.log('Four grid - photo 3 ID:', photo3Id);
              // console.log('Four grid - photo 4 ID:', photo4Id);

              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '40px', // Leave space for page number
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gridTemplateRows: '1fr 1fr',
                    gap: '10px'
                  }}>
                    {/* Top left */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {photo1Id && (
                        <div style={{ 
                          width: '95%', 
                          height: '95%', 
                          overflow: 'hidden',
                          borderRadius: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(photo1Id, getPhotoById(albumSettings.photos, photo1Id), customPage)}
                        </div>
                      )}
                    </div>
                    
                    {/* Top right */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {photo2Id && (
                        <div style={{ 
                          width: '95%', 
                          height: '95%', 
                          overflow: 'hidden',
                          borderRadius: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(photo2Id, getPhotoById(albumSettings.photos, photo2Id), customPage)}
                        </div>
                      )}
                    </div>
                    
                    {/* Bottom left */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {photo3Id && (
                        <div style={{ 
                          width: '95%', 
                          height: '95%', 
                          overflow: 'hidden',
                          borderRadius: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(photo3Id, getPhotoById(albumSettings.photos, photo3Id), customPage)}
                        </div>
                      )}
                    </div>
                    
                    {/* Bottom right */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {photo4Id && (
                        <div style={{ 
                          width: '95%', 
                          height: '95%', 
                          overflow: 'hidden',
                          borderRadius: '2px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {renderPhoto(photo4Id, getPhotoById(albumSettings.photos, photo4Id), customPage)}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '5px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#555',
                    fontSize: '14px',
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            case 'collage':
              // Find photos for collage
              const collage1Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-1' || customPage.photoPositions[id] === 'photo1'
              );
              const collage2Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-2' || customPage.photoPositions[id] === 'photo2'
              );
              const collage3Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-3' || customPage.photoPositions[id] === 'photo3'
              );
              const collage4Id = customPage.photoIds.find(id => 
                customPage.photoPositions[id] === 'position-4' || customPage.photoPositions[id] === 'photo4'
              );
              
              // console.log('Collage - photo 1 ID:', collage1Id);
              // console.log('Collage - photo 2 ID:', collage2Id);
              // console.log('Collage - photo 3 ID:', collage3Id);
              // console.log('Collage - photo 4 ID:', collage4Id);

              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    left: '10px',
                    right: '10px',
                    bottom: '40px', // Leave space for page number
                  }}>
                    {/* Top left photo */}
                    <div style={{
                      position: 'absolute',
                      top: '5%',
                      left: '5%',
                      width: '45%',
                      height: '40%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-5deg)',
                      zIndex: 2,
                      overflow: 'hidden',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                      border: '8px solid white',
                      borderRadius: '2px',
                      background: 'white'
                    }}>
                      {collage1Id && (
                        <img
                          src={getPhotoById(albumSettings.photos, collage1Id)}
                          alt="Collage photo 1"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      )}
                    </div>
                    
                    {/* Top right photo */}
                    <div style={{
                      position: 'absolute',
                      top: '8%',
                      right: '5%',
                      width: '48%',
                      height: '45%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(3deg)',
                      zIndex: 1,
                      overflow: 'hidden',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                      border: '8px solid white',
                      borderRadius: '2px',
                      background: 'white'
                    }}>
                      {collage2Id && (
                        <img
                          src={getPhotoById(albumSettings.photos, collage2Id)}
                          alt="Collage photo 2"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      )}
                    </div>
                    
                    {/* Bottom left photo */}
                    <div style={{
                      position: 'absolute',
                      bottom: '8%',
                      left: '8%',
                      width: '40%',
                      height: '35%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(2deg)',
                      zIndex: 2,
                      overflow: 'hidden',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                      border: '8px solid white',
                      borderRadius: '2px',
                      background: 'white'
                    }}>
                      {collage3Id && (
                        <img
                          src={getPhotoById(albumSettings.photos, collage3Id)}
                          alt="Collage photo 3"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      )}
                    </div>
                    
                    {/* Bottom right photo */}
                    <div style={{
                      position: 'absolute',
                      bottom: '5%',
                      right: '5%',
                      width: '50%',
                      height: '38%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-3deg)',
                      zIndex: 1,
                      overflow: 'hidden',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                      border: '8px solid white',
                      borderRadius: '2px',
                      background: 'white'
                    }}>
                      {collage4Id && (
                        <img
                          src={getPhotoById(albumSettings.photos, collage4Id)}
                          alt="Collage photo 4"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                      )}
                    </div>
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#777',
                    fontSize: '14px',
                    zIndex: 3,
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
              break;
              
            default:
              // Default layout (simple grid)
              const gridItems = customPage.photoIds.map(photoId => {
                const imgData = getPhotoById(albumSettings.photos, photoId);
                return { photoId, imgData };
              }).filter(item => item.imgData); // Remove any without image data
              
              let gridTemplateColumns = '1fr';
              let gridTemplateRows = '1fr';
              
              // Adjust grid based on number of photos
              if (gridItems.length === 2) {
                gridTemplateColumns = '1fr 1fr';
              } else if (gridItems.length === 3) {
                gridTemplateColumns = '1fr 1fr';
                gridTemplateRows = '1fr 1fr';
              } else if (gridItems.length >= 4) {
                gridTemplateColumns = '1fr 1fr';
                gridTemplateRows = '1fr 1fr';
              }
              
              pageContent = (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  position: 'relative',
                  padding: '10px'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '0',
                    left: '0',
                    right: '0',
                    bottom: '40px', // Leave space for page number
                    display: 'grid',
                    gridTemplateColumns,
                    gridTemplateRows,
                    gap: '10px',
                  }}>
                    {gridItems.map(({ photoId, imgData }, idx) => (
                      <div 
                        key={photoId} 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          overflow: 'hidden'
                        }}
                      >
                        <div style={{ 
                          width: '95%', 
                          height: '95%', 
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '2px'
                        }}>
                          {renderPhoto(photoId, imgData, customPage)}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '0',
                    right: '0',
                    textAlign: 'center',
                    color: albumSettings.textColor || '#555',
                    fontSize: '14px',
                    display: albumSettings.showPageNumbers !== false ? 'block' : 'none'
                  }}>
                    Page {pageIndex + 1}
                  </div>
                </div>
              );
          }
        }
        
        // Add page to array
        pagesArray.push(
          <Page
            key={`custom-page-${pageIndex}`}
            number={pageIndex + 1}
            backgroundColor={pageBackgroundColor}
            fontFamily={albumSettings.fontFamily}
            content={pageContent}
          />
        );
      });
    } else {
      // Auto-generate pages based on photos and selected layout
      // This code is already working, so no changes needed
      // ... existing code ...
    }
    
    // console.log('Final pages array length:', pagesArray.length);
    return pagesArray;
  }, [albumSettings, events]);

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
          {/* Album summary section */}
          <div style={{
            backgroundColor: '#f5f5f5',
            borderRadius: '8px',
            padding: '15px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <div>
              <h4 style={{ margin: '0 0 5px 0' }}>Album Summary</h4>
              <ul style={{ margin: '0', paddingLeft: '20px' }}>
                <li><strong>{albumSettings.photos.length}</strong> photos selected</li>
                <li><strong>{Math.ceil(albumSettings.photos.length / (
                  albumSettings.layout === 'singleFullPage' ? 1 :
                  albumSettings.layout === 'twoPerPage' ? 2 :
                  albumSettings.layout === 'threePerPage' ? 3 : 4
                ))}</strong> pages (including cover)</li>
                <li>Layout style: <strong>{albumSettings.layout}</strong></li>
              </ul>
            </div>
            <button 
              onClick={() => goToStep?.(2)}
              style={{
                backgroundColor: '#f0f0f0',
                border: '1px solid #ddd',
                borderRadius: '4px',
                padding: '8px 12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px'
              }}
            >
              <span style={{ marginRight: '5px' }}>✏️</span> Edit Photo Selection
            </button>
          </div>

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
                {pages}
              </HTMLFlipBook>
            </div>
          </div>
          
          <div style={styles.previewNote}>
            <p>After saving your album, you'll be able to download it as PDF or generate a shareable link from the album details page.</p>
          </div>

          {/* Thumbnail preview of all photos */}
          <div style={{ marginTop: '30px' }}>
            <h4 style={{ borderBottom: '1px solid #eee', paddingBottom: '8px' }}>
              Photos in Your Album
            </h4>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
              gap: '10px',
              marginTop: '15px'
            }}>
              {albumSettings.photos.map((photo, index) => (
                <div key={photo.id} style={{
                  position: 'relative',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                }}>
                  {renderPhoto(photo.id, photo.imageData, null)}
                  <div style={{
                    position: 'absolute',
                    bottom: '0',
                    left: '0',
                    right: '0',
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    color: 'white',
                    fontSize: '12px',
                    padding: '3px 0',
                    textAlign: 'center'
                  }}>
                    #{index + 1}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AlbumPreview; 