import React, { useRef, useState, useEffect } from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';
import dynamic from 'next/dynamic';
import { jsPDF } from 'jspdf';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';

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
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [shareableLink, setShareableLink] = useState<string | null>(null);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [savedAlbumId, setSavedAlbumId] = useState<string | null>(null);
  const bookRef = useRef<any>(null);
  const router = useRouter();
  const { user } = useAuth();

  // Find the event name
  const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';
  
  // Generate PDF
  const generatePDF = async () => {
    setIsGeneratingPdf(true);
    try {
      // Create new PDF document
      const pdf = new jsPDF('landscape', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();
      
      // Add cover page
      pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
      pdf.rect(0, 0, width, height, 'F');
      pdf.setTextColor(0, 0, 0); // Black text
      pdf.setFont(albumSettings.fontFamily.split(',')[0] || 'helvetica');
      pdf.setFontSize(30);
      
      // Title on cover page
      const title = albumSettings.coverTitle || eventName;
      pdf.text(title, width / 2, height / 2, { align: 'center' });
      pdf.setFontSize(14);
      pdf.text(`Created on ${new Date().toLocaleDateString()}`, width / 2, height / 2 + 15, { align: 'center' });
      
      // Handle different layout styles for the PDF
      const photos = [...albumSettings.photos];
      
      switch(albumSettings.layout) {
        case 'twoPerPage':
          // Two photos side by side on each page
          for (let i = 0; i < photos.length; i += 2) {
            pdf.addPage();
            pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
            pdf.rect(0, 0, width, height, 'F');
            
            // Left photo
            const leftPhoto = photos[i];
            const imgWidth1 = width * 0.4; // 40% of page width
            const imgHeight1 = height * 0.8; // 80% of page height
            pdf.addImage(
              leftPhoto.imageData,
              'JPEG',
              width * 0.1, // 10% margin from left
              height / 2 - imgHeight1 / 2,
              imgWidth1,
              imgHeight1
            );
            
            // Right photo if available
            if (i + 1 < photos.length) {
              const rightPhoto = photos[i + 1];
              const imgWidth2 = width * 0.4; // 40% of page width
              const imgHeight2 = height * 0.8; // 80% of page height
              pdf.addImage(
                rightPhoto.imageData,
                'JPEG',
                width * 0.5, // 50% from left side
                height / 2 - imgHeight2 / 2,
                imgWidth2,
                imgHeight2
              );
            }
            
            // Page number
            pdf.setFontSize(10);
            pdf.text(`Page ${Math.floor(i / 2) + 1}`, width / 2, height - 10, { align: 'center' });
          }
          break;
          
        case 'threePerPage':
          // One large photo with two smaller ones
          for (let i = 0; i < photos.length; i += 3) {
            pdf.addPage();
            pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
            pdf.rect(0, 0, width, height, 'F');
            
            // Main photo (left)
            const mainPhoto = photos[i];
            const mainWidth = width * 0.5; // 50% of page width
            const mainHeight = height * 0.8; // 80% of page height
            pdf.addImage(
              mainPhoto.imageData,
              'JPEG',
              width * 0.05, // 5% margin from left
              height / 2 - mainHeight / 2,
              mainWidth,
              mainHeight
            );
            
            // First small photo if available
            if (i + 1 < photos.length) {
              const smallPhoto1 = photos[i + 1];
              const smallWidth1 = width * 0.35; // 35% of page width
              const smallHeight1 = height * 0.35; // 35% of page height
              pdf.addImage(
                smallPhoto1.imageData,
                'JPEG',
                width * 0.6, // 60% from left side
                height * 0.2, // 20% from top
                smallWidth1,
                smallHeight1
              );
            }
            
            // Second small photo if available
            if (i + 2 < photos.length) {
              const smallPhoto2 = photos[i + 2];
              const smallWidth2 = width * 0.35; // 35% of page width
              const smallHeight2 = height * 0.35; // 35% of page height
              pdf.addImage(
                smallPhoto2.imageData,
                'JPEG',
                width * 0.6, // 60% from left side
                height * 0.6, // 60% from top
                smallWidth2,
                smallHeight2
              );
            }
            
            // Page number
            pdf.setFontSize(10);
            pdf.text(`Page ${Math.floor(i / 3) + 1}`, width / 2, height - 10, { align: 'center' });
          }
          break;
          
        case 'collage':
          // Collage style with 4 photos per page
          for (let i = 0; i < photos.length; i += 4) {
            pdf.addPage();
            pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
            pdf.rect(0, 0, width, height, 'F');
            
            // Add photos in collage style
            if (i < photos.length) {
              pdf.addImage(
                photos[i].imageData,
                'JPEG',
                width * 0.1,
                height * 0.15,
                width * 0.35,
                height * 0.3
              );
            }
            
            if (i + 1 < photos.length) {
              pdf.addImage(
                photos[i + 1].imageData,
                'JPEG',
                width * 0.55,
                height * 0.2,
                width * 0.35,
                height * 0.35
              );
            }
            
            if (i + 2 < photos.length) {
              pdf.addImage(
                photos[i + 2].imageData,
                'JPEG',
                width * 0.15,
                height * 0.55,
                width * 0.3,
                height * 0.3
              );
            }
            
            if (i + 3 < photos.length) {
              pdf.addImage(
                photos[i + 3].imageData,
                'JPEG',
                width * 0.5,
                height * 0.6,
                width * 0.4,
                height * 0.25
              );
            }
            
            // Page number
            pdf.setFontSize(10);
            pdf.text(`Page ${Math.floor(i / 4) + 1}`, width / 2, height - 10, { align: 'center' });
          }
          break;
          
        case 'singleFullPage':
        default:
          // Default: One photo per page (original implementation)
          albumSettings.photos.forEach((photo, index) => {
            // Add a new page for each photo
            pdf.addPage();
            pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
            pdf.rect(0, 0, width, height, 'F');
            
            // Add image
            const imgWidth = width * 0.8; // 80% of page width
            const imgHeight = height * 0.8; // 80% of page height
            pdf.addImage(
              photo.imageData,
              'JPEG',
              width / 2 - imgWidth / 2,
              height / 2 - imgHeight / 2,
              imgWidth,
              imgHeight
            );
            
            // Page number
            pdf.setFontSize(10);
            pdf.text(`Page ${index + 1} of ${albumSettings.photos.length}`, width / 2, height - 10, { align: 'center' });
          });
      }
      
      // Save the PDF
      pdf.save(`${title.replace(/\s+/g, '_')}_album.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('There was an error generating the PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Generate a real shareable link
  const generateShareableLink = async () => {
    setIsGeneratingLink(true);
    
    try {
      // If we already have a saved album, use that ID for the link
      if (savedAlbumId) {
        // Generate the shareable link with the deployment URL
        const shareUrl = `https://event-live-feed.vercel.app/shared-albums/${savedAlbumId}`;
        setShareableLink(shareUrl);
        setIsGeneratingLink(false);
        return;
      }
      
      // Create a unique ID for the album if Firestore fails
      const fallbackId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      
      try {
        // Save the album to Firestore first
        const albumData = {
          eventId: albumSettings.eventId,
          style: albumSettings.style,
          backgroundColor: albumSettings.backgroundColor,
          fontFamily: albumSettings.fontFamily,
          coverTitle: albumSettings.coverTitle,
          layout: albumSettings.layout, // Include layout for photo arrangement
          photoRefs: albumSettings.photos.map(photo => ({
            id: photo.id,
            // Don't save the full image data to Firestore, just indicate if it's an uploaded photo
            isUploaded: photo.id.startsWith('uploaded_')
          })),
          createdAt: serverTimestamp(),
          eventName: eventName,
          userId: user?.uid || 'anonymous' // Include the userId for permission checks, use 'anonymous' if not logged in
        };
        
        // Save to public_albums collection for shared access
        const docRef = await addDoc(collection(db, 'public_albums'), albumData);
        
        // Set the album ID for future use
        setSavedAlbumId(docRef.id);
        
        // Generate the shareable link with the deployment URL
        const shareUrl = `https://event-live-feed.vercel.app/shared-albums/${docRef.id}`;
        setShareableLink(shareUrl);
      } catch (firestoreError) {
        console.error('Error saving to Firestore:', firestoreError);
        
        // Fallback: Use local storage as temporary storage and create a link anyway
        localStorage.setItem(`temp_album_${fallbackId}`, JSON.stringify({
          ...albumSettings,
          eventName,
          createdAt: new Date().toISOString()
        }));
        
        // Generate fallback link
        const fallbackUrl = `https://event-live-feed.vercel.app/shared-albums/${fallbackId}`;
        setShareableLink(fallbackUrl);
        setSavedAlbumId(fallbackId);
        
        // Show a warning to the user
        alert('Your album has been temporarily saved. The shareable link might not work perfectly due to browser restrictions.');
      }
    } catch (error) {
      console.error('Error creating shareable link:', error);
      alert('Failed to create shareable link. Please try again or try downloading as PDF instead.');
    } finally {
      setIsGeneratingLink(false);
    }
  };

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
      case 'singleFullPage':
        // One photo per page (default)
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
        break;
        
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

  // View the full-screen album
  const viewFullScreenAlbum = () => {
    if (savedAlbumId && shareableLink) {
      window.open(shareableLink, '_blank');
    } else {
      // Generate a link first if we don't have one
      generateShareableLink();
    }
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
    actionsContainer: {
      display: 'flex',
      justifyContent: 'center',
      gap: '15px',
      marginBottom: '20px'
    },
    button: {
      padding: '10px 16px',
      borderRadius: '4px',
      cursor: 'pointer',
      border: 'none',
      fontWeight: 'bold' as const,
      display: 'flex',
      alignItems: 'center',
      gap: '5px'
    },
    downloadButton: {
      backgroundColor: '#2196f3',
      color: 'white'
    },
    shareButton: {
      backgroundColor: '#ff9800',
      color: 'white'
    },
    viewButton: {
      backgroundColor: '#4caf50',
      color: 'white'
    },
    shareLinkContainer: {
      backgroundColor: '#f5f5f5',
      padding: '15px',
      borderRadius: '4px',
      marginTop: '20px',
      textAlign: 'center' as const
    },
    linkInput: {
      width: '100%',
      padding: '8px',
      borderRadius: '4px',
      border: '1px solid #ddd',
      marginTop: '10px',
      fontFamily: 'monospace'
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
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Album Preview</h3>
        <p>Preview your album and create a shareable version.</p>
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

          <div style={styles.actionsContainer}>
            <button
              style={{ ...styles.button, ...styles.downloadButton }}
              onClick={generatePDF}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? 'Generating PDF...' : 'Download as PDF'}
            </button>
            <button
              style={{ ...styles.button, ...styles.shareButton }}
              onClick={generateShareableLink}
              disabled={isGeneratingLink}
            >
              {isGeneratingLink ? 'Generating Link...' : 'Generate Shareable Link'}
            </button>
            {shareableLink && (
              <button
                style={{ ...styles.button, ...styles.viewButton }}
                onClick={viewFullScreenAlbum}
              >
                View Full-Screen Album
              </button>
            )}
          </div>

          {shareableLink && (
            <div style={styles.shareLinkContainer}>
              <p>Your album is ready to share! Use this link:</p>
              <input
                type="text"
                value={shareableLink}
                readOnly
                style={styles.linkInput}
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <p style={{ fontSize: '12px', marginTop: '10px' }}>
                Anyone with this link can view your album.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AlbumPreview; 