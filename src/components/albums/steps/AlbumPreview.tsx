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
const Page: React.FC<PageProps> = React.forwardRef(({ content, backgroundColor, fontFamily }, ref: any) => {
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
      
      // Add photos on subsequent pages
      albumSettings.photos.forEach((photo, index) => {
        // Add a new page for each photo (except the first one)
        if (index > 0) {
          pdf.addPage();
          pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
          pdf.rect(0, 0, width, height, 'F');
        } else {
          pdf.addPage();
          pdf.setFillColor(albumSettings.backgroundColor.replace('#', ''));
          pdf.rect(0, 0, width, height, 'F');
        }
        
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
      });
      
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
    
    // Cover page
    pages.push(
      <Page
        key="cover"
        number={0}
        backgroundColor={albumSettings.backgroundColor}
        fontFamily={albumSettings.fontFamily}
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
    
    // Photo pages
    albumSettings.photos.forEach((photo, index) => {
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