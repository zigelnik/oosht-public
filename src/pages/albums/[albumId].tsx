import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { doc, getDoc, deleteDoc, updateDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import AppLayout from '@/components/layouts/AppLayout';
import Link from 'next/link';
import jsPDF from 'jspdf';

interface Album {
  id: string;
  title: string;
  eventName: string;
  eventId: string;
  createdAt: any;
  lastUpdated: any;
  status: string;
  designSettings: {
    cover: string;
    layout: string;
    font: string;
    color: string;
    coverTexture: string;
    coverBorder: string;
    coverShadow: string;
  };
  pages: Array<{
    pageNumber: number;
    photos: Array<{
      id: string;
      position: string;
      isUploaded: boolean;
    }>;
  }>;
  ownerId: string;
  sharedId?: string;
}

const AlbumDetailsPage = () => {
  const router = useRouter();
  const { albumId } = router.query;
  const { user } = useAuth();
  const [album, setAlbum] = useState<Album | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<{ [key: string]: string }>({});
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [isGeneratingShareLink, setIsGeneratingShareLink] = useState(false);
  const [shareableLink, setShareableLink] = useState<string | null>(null);

  useEffect(() => {
    const fetchAlbumDetails = async () => {
      if (!albumId) return;

      try {
        const albumRef = doc(db, 'albums', albumId as string);
        const albumDoc = await getDoc(albumRef);

        if (!albumDoc.exists()) {
          setError('Album not found');
          setLoading(false);
          return;
        }

        const albumData = {
          id: albumDoc.id,
          ...albumDoc.data(),
          status: albumDoc.data().status || 'draft' // Default to draft if not specified
        } as Album;

        // Check if user has permission
        if (albumData.ownerId !== user?.uid) {
          setError('You do not have permission to view this album');
          setLoading(false);
          return;
        }

        setAlbum(albumData);

        // Fetch photos for this album (This would need to be implemented based on how you store photos)
        // This is a placeholder - you would replace with your actual photo fetching logic
        const fetchedPhotos: { [key: string]: string } = {};
        // Example of what this might look like:
        // for (const page of albumData.pages) {
        //   for (const photo of page.photos) {
        //     if (!fetchedPhotos[photo.id]) {
        //       // Fetch photo from your storage solution
        //       const photoData = await fetchPhotoById(photo.id);
        //       fetchedPhotos[photo.id] = photoData;
        //     }
        //   }
        // }
        setPhotos(fetchedPhotos);

      } catch (error) {
        console.error('Error fetching album details:', error);
        setError('Failed to load album details');
      } finally {
        setLoading(false);
      }
    };

    // Only fetch if we have a user and an albumId
    if (user && albumId) {
      fetchAlbumDetails();
    } else if (!loading && user === null && albumId) {
      // Only redirect to login if we're not loading AND user is confirmed null
      router.push('/login');
    }
  }, [albumId, user, router, loading]);

  const handleDeleteAlbum = async () => {
    if (!album || !user || isDeleting) return;

    if (!deleteConfirm) {
      setDeleteConfirm(true);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'albums', album.id));
      router.push('/albums');
    } catch (error) {
      console.error('Error deleting album:', error);
      setError('Failed to delete album');
      setIsDeleting(false);
      setDeleteConfirm(false);
    }
  };

  const handlePublishAlbum = async () => {
    if (!album || !user || isPublishing) return;

    if (!publishConfirm) {
      setPublishConfirm(true);
      return;
    }

    setIsPublishing(true);
    try {
      const albumRef = doc(db, 'albums', album.id);
      await updateDoc(albumRef, {
        status: 'published',
        lastUpdated: new Date()
      });
      
      // Update local state
      setAlbum({
        ...album,
        status: 'published'
      });
      
      // Reset states
      setPublishConfirm(false);
      setIsPublishing(false);
      
    } catch (error) {
      console.error('Error publishing album:', error);
      setError('Failed to publish album');
      setIsPublishing(false);
      setPublishConfirm(false);
    }
  };

  const handleGeneratePDF = async () => {
    if (!album) return;
    
    setIsGeneratingPdf(true);
    try {
      // Create new PDF document
      const pdf = new jsPDF('landscape', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();

      // Add cover page
      pdf.setFillColor(album.designSettings.color.replace('#', ''));
      pdf.rect(0, 0, width, height, 'F');
      pdf.setTextColor(0, 0, 0); // Black text
      pdf.setFont(album.designSettings.font.split(',')[0] || 'helvetica');
      pdf.setFontSize(30);
      
      // Title on cover page
      pdf.text(album.title, width / 2, height / 2, { align: 'center' });
      pdf.setFontSize(14);
      pdf.text(`Created for ${album.eventName}`, width / 2, height / 2 + 15, { align: 'center' });
      
      // Add pages based on album layout
      const pagesData = album.pages || [];
      
      // Helper function to create a placeholder image
      const createPlaceholder = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 300;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = "#f0f0f0";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#999999";
          ctx.font = "20px Arial";
          ctx.textAlign = "center";
          ctx.fillText("Photo Placeholder", canvas.width/2, canvas.height/2);
        }
        return canvas.toDataURL('image/jpeg');
      };
      
      // Process each page
      for (const page of pagesData) {
        const photos = page.photos || [];
        if (photos.length === 0) continue;
        
        // Add a new page
        pdf.addPage();
        pdf.setFillColor(album.designSettings.color.replace('#', ''));
        pdf.rect(0, 0, width, height, 'F');
        
        // Add page number
        pdf.setFontSize(10);
        pdf.text(`Page ${page.pageNumber} of ${pagesData.length}`, width / 2, height - 10, { align: 'center' });
        
        // Fetch photo data for this page
        const photoData = [];
        
        for (const photo of photos) {
          try {
            let imageData;
            
            if (photo.isUploaded) {
              // For uploaded photos, use a placeholder
              imageData = createPlaceholder();
            } else {
              // Fetch from posts collection
              const photoDoc = await getDoc(doc(db, 'posts', photo.id));
              imageData = photoDoc.exists() ? photoDoc.data().imageData : createPlaceholder();
            }
            
            photoData.push({
              id: photo.id,
              position: photo.position,
              imageData: imageData
            });
          } catch (error) {
            console.error(`Error fetching photo ${photo.id}:`, error);
            photoData.push({
              id: photo.id,
              position: photo.position,
              imageData: createPlaceholder()
            });
          }
        }
        
        // Add photos to PDF based on layout
        const layout = album.designSettings.layout || 'singleFullPage';
        
        switch (layout) {
          case 'twoPerPage':
            // Two photos side by side
            if (photoData[0]) {
              try {
                pdf.addImage(
                  photoData[0].imageData, 
                  'JPEG', 
                  20, 
                  30, 
                  width / 2 - 30, 
                  height - 60
                );
              } catch (e) {
                console.error('Error adding first image:', e);
              }
            }
            
            if (photoData[1]) {
              try {
                pdf.addImage(
                  photoData[1].imageData, 
                  'JPEG', 
                  width / 2 + 10, 
                  30, 
                  width / 2 - 30, 
                  height - 60
                );
              } catch (e) {
                console.error('Error adding second image:', e);
              }
            }
            break;
            
          case 'threePerPage':
            // One large photo with two smaller ones
            if (photoData[0]) {
              try {
                pdf.addImage(
                  photoData[0].imageData, 
                  'JPEG', 
                  20, 
                  30, 
                  width * 0.6 - 30, 
                  height - 60
                );
              } catch (e) {
                console.error('Error adding main image:', e);
              }
            }
            
            if (photoData[1]) {
              try {
                pdf.addImage(
                  photoData[1].imageData, 
                  'JPEG', 
                  width * 0.6 + 10, 
                  30, 
                  width * 0.4 - 30, 
                  height / 2 - 40
                );
              } catch (e) {
                console.error('Error adding top-right image:', e);
              }
            }
            
            if (photoData[2]) {
              try {
                pdf.addImage(
                  photoData[2].imageData, 
                  'JPEG', 
                  width * 0.6 + 10, 
                  height / 2 + 10, 
                  width * 0.4 - 30, 
                  height / 2 - 40
                );
              } catch (e) {
                console.error('Error adding bottom-right image:', e);
              }
            }
            break;
            
          case 'collage':
            // Four photos in collage style
            const positions = [
              { x: 20, y: 20, w: width / 2 - 30, h: height / 2 - 30 },
              { x: width / 2 + 10, y: 20, w: width / 2 - 30, h: height / 2 - 30 },
              { x: 20, y: height / 2 + 10, w: width / 2 - 30, h: height / 2 - 30 },
              { x: width / 2 + 10, y: height / 2 + 10, w: width / 2 - 30, h: height / 2 - 30 }
            ];
            
            photoData.forEach((photo, index) => {
              if (index < 4) {
                try {
                  const pos = positions[index];
                  pdf.addImage(
                    photo.imageData, 
                    'JPEG', 
                    pos.x, 
                    pos.y, 
                    pos.w, 
                    pos.h
                  );
                } catch (e) {
                  console.error(`Error adding collage image ${index}:`, e);
                }
              }
            });
            break;
            
          case 'singleFullPage':
          default:
            // Single photo per page
            if (photoData[0]) {
              try {
                pdf.addImage(
                  photoData[0].imageData, 
                  'JPEG', 
                  30, 
                  30, 
                  width - 60, 
                  height - 80
                );
              } catch (e) {
                console.error('Error adding image:', e);
              }
            }
            break;
        }
      }
      
      // Save the PDF
      pdf.save(`${album.title.replace(/\s+/g, '_')}_album.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      setError('There was an error generating the PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleGenerateShareableLink = async () => {
    if (!album) return;
    
    setIsGeneratingShareLink(true);
    try {
      // Create a public copy of the album in the public_albums collection
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      // Check if we already created a shared version
      if (album.sharedId) {
        // Use existing shared ID
        const baseUrl = getBaseUrl();
        const shareUrl = `${baseUrl}/shared-albums/${album.sharedId}`;
        setShareableLink(shareUrl);
        setIsGeneratingShareLink(false);
        return;
      }

      // Create a public version of this album
      const publicAlbumData = {
        eventId: album.eventId,
        eventName: album.eventName,
        style: album.designSettings.cover,
        backgroundColor: album.designSettings.color,
        fontFamily: album.designSettings.font,
        coverTitle: album.title,
        layout: album.designSettings.layout,
        coverTexture: album.designSettings.coverTexture,
        coverBorder: album.designSettings.coverBorder,
        coverShadow: album.designSettings.coverShadow,
        createdAt: serverTimestamp(),
        // Convert the album pages structure to photoRefs format expected by shared album
        photoRefs: album.pages.flatMap(page => 
          page.photos.map(photo => ({
            id: photo.id,
            isUploaded: photo.isUploaded || false
          }))
        ),
        originalAlbumId: album.id,
        ownerId: album.ownerId,
      };
      
      // Add to public_albums collection
      const docRef = await addDoc(collection(db, 'public_albums'), publicAlbumData);
      
      // Update the original album with the shared ID reference
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'albums', album.id), {
        sharedId: docRef.id
      });
      
      // Generate shareable link using the proper base URL
      const baseUrl = getBaseUrl();
      const shareUrl = `${baseUrl}/shared-albums/${docRef.id}`;
      setShareableLink(shareUrl);
      
    } catch (error) {
      console.error('Error generating shareable link:', error);
      setError('Failed to create shareable link. Please try again.');
    } finally {
      setIsGeneratingShareLink(false);
    }
  };
  
  // Get base URL for generating links - prioritizes environment variable
  const getBaseUrl = () => {
    if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_BASE_URL) {
      return process.env.NEXT_PUBLIC_BASE_URL;
    }
    
    if (typeof window !== 'undefined') {
      // For production, use deployed domain
      return window.location.origin;
    }
    
    // Default fallback (should rarely be used)
    return '';
  };
  
  const handleCopyShareLink = () => {
    if (shareableLink) {
      try {
        // Try to use the clipboard API if available
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(shareableLink)
            .then(() => {
              alert('Link copied to clipboard!');
            })
            .catch(err => {
              console.error('Failed to copy link using Clipboard API:', err);
              fallbackCopyToClipboard(shareableLink);
            });
        } else {
          // Fallback for browsers without clipboard API
          fallbackCopyToClipboard(shareableLink);
        }
      } catch (error) {
        console.error('Error copying to clipboard:', error);
        alert('Could not copy automatically. Please copy this link manually: ' + shareableLink);
      }
    }
  };

  // Fallback copy method using a temporary input element
  const fallbackCopyToClipboard = (text: string) => {
    try {
      // Create a temporary text area element
      const textArea = document.createElement('textarea');
      textArea.value = text;
      
      // Make it invisible but part of the document
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      
      // Select and copy
      textArea.select();
      document.execCommand('copy');
      
      // Clean up
      document.body.removeChild(textArea);
      alert('Link copied to clipboard!');
    } catch (err) {
      console.error('Fallback copy failed:', err);
      alert('Could not copy automatically. Please copy this link manually: ' + text);
    }
  };

  const handleEditAlbum = () => {
    router.push({
      pathname: '/events/album',
      query: { 
        eventId: album?.eventId,
        albumId: album?.id,
        action: 'edit'
      }
    });
  };

  // Move styles definition first, with safe default values for album properties
  const styles = {
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '30px'
    },
    title: {
      fontSize: '24px',
      fontWeight: 'bold' as const
    },
    statusTag: {
      display: 'inline-block',
      padding: '4px 10px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 'bold' as const,
      textTransform: 'uppercase' as const,
      marginLeft: '10px'
    },
    draftTag: {
      backgroundColor: '#ffecb3',
      color: '#ff8f00'
    },
    publishedTag: {
      backgroundColor: '#c8e6c9',
      color: '#2e7d32'
    },
    detailsContainer: {
      display: 'flex',
      gap: '20px',
      marginBottom: '30px'
    },
    coverPreview: {
      width: '300px',
      height: '200px',
      background: album?.designSettings?.coverTexture || 'linear-gradient(45deg, #f5f5f5, #ffffff)',
      border: album?.designSettings?.coverBorder || '1px solid #e0e0e0',
      boxShadow: album?.designSettings?.coverShadow || '0 4px 8px rgba(0,0,0,0.1)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: album?.designSettings?.font || 'Arial, sans-serif',
      borderRadius: '8px'
    },
    albumDetails: {
      flex: 1
    },
    detailsRow: {
      marginBottom: '10px',
      display: 'flex'
    },
    detailsLabel: {
      fontWeight: 'bold' as const,
      width: '120px'
    },
    detailsValue: {
      flex: 1
    },
    buttonsContainer: {
      display: 'flex',
      gap: '10px',
      marginTop: '20px'
    },
    button: {
      padding: '8px 16px',
      borderRadius: '4px',
      cursor: 'pointer',
      border: 'none',
      fontWeight: 'bold' as const
    },
    primaryButton: {
      backgroundColor: '#4caf50',
      color: 'white'
    },
    secondaryButton: {
      backgroundColor: '#f0f0f0',
      color: '#333'
    },
    dangerButton: {
      backgroundColor: '#f44336',
      color: 'white'
    },
    warningButton: {
      backgroundColor: '#ff9800',
      color: 'white'
    },
    disabledButton: {
      opacity: 0.5,
      cursor: 'not-allowed',
      backgroundColor: '#ccc',
      color: '#666'
    },
    lockedBadge: {
      position: 'absolute' as const,
      top: '-8px',
      right: '-8px',
      backgroundColor: '#ffb74d',
      color: '#fff',
      fontSize: '10px',
      padding: '2px 6px',
      borderRadius: '10px',
      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
    },
    buttonWrapper: {
      position: 'relative' as const,
      display: 'inline-block'
    },
    actionsContainer: {
      display: 'flex',
      gap: '10px',
      flexWrap: 'wrap' as const,
      marginTop: '20px'
    },
    shareContainer: {
      marginTop: '20px',
      padding: '15px',
      backgroundColor: '#f5f5f5',
      borderRadius: '8px',
      display: shareableLink ? 'block' : 'none'
    },
    linkInput: {
      width: '100%',
      padding: '8px',
      borderRadius: '4px',
      border: '1px solid #ddd',
      marginTop: '10px',
      marginBottom: '10px',
      fontFamily: 'monospace',
      fontSize: '14px'
    },
    copyButton: {
      backgroundColor: '#2196f3',
      color: 'white',
      padding: '8px 15px',
      borderRadius: '4px',
      border: 'none',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: 'bold' as const
    }
  };

  // Status tag styling (after styles definition)
  const statusTagStyle = {
    ...styles.statusTag,
    ...(album?.status === 'published' ? styles.publishedTag : styles.draftTag)
  };

  // Format the date
  const createdDate = album?.createdAt 
    ? new Date(album.createdAt.seconds * 1000).toLocaleDateString() 
    : 'Unknown date';
    
  const updatedDate = album?.lastUpdated
    ? new Date(album.lastUpdated.seconds * 1000).toLocaleDateString()
    : createdDate;

  if (loading) {
    return (
      <AppLayout>
        <div>Loading album details...</div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div style={{ color: 'red' }}>{error}</div>
        <Link href="/albums">
          <button>Back to Albums</button>
        </Link>
      </AppLayout>
    );
  }

  if (!album) {
    return (
      <AppLayout>
        <div>Album not found</div>
        <Link href="/albums">
          <button>Back to Albums</button>
        </Link>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={styles.container}>
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h1 style={styles.title}>{album?.title}</h1>
            <span style={statusTagStyle}>{album?.status}</span>
          </div>
          <div>
            <Link href="/albums">
              <button style={{...styles.button, ...styles.secondaryButton, marginRight: '10px'}}>
                Back to Albums
              </button>
            </Link>
          </div>
        </div>

        <div style={styles.detailsContainer}>
          <div style={styles.coverPreview}>
            <div style={{ textAlign: 'center' }}>
              {album?.title}
            </div>
          </div>
          <div style={styles.albumDetails}>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Event:</div>
              <div style={styles.detailsValue}>{album?.eventName}</div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Created:</div>
              <div style={styles.detailsValue}>{createdDate}</div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Last Updated:</div>
              <div style={styles.detailsValue}>{updatedDate}</div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Status:</div>
              <div style={styles.detailsValue}>
                <span style={statusTagStyle}>{album?.status}</span>
                {album?.status === 'draft' && (
                  <span style={{ marginLeft: '10px', fontSize: '12px', color: '#666' }}>
                    (Draft albums can be edited and published)
                  </span>
                )}
              </div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Cover Style:</div>
              <div style={styles.detailsValue}>{album?.designSettings?.cover || 'Default'}</div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Layout:</div>
              <div style={styles.detailsValue}>{album?.designSettings?.layout || 'Default'}</div>
            </div>
            <div style={styles.detailsRow}>
              <div style={styles.detailsLabel}>Total Pages:</div>
              <div style={styles.detailsValue}>{album?.pages?.length || 0}</div>
            </div>

            <div style={styles.buttonsContainer}>
              <div style={styles.buttonWrapper}>
                <button 
                  style={{
                    ...styles.button, 
                    ...styles.primaryButton,
                    ...(album?.status !== 'published' ? styles.disabledButton : {})
                  }}
                  onClick={handleGeneratePDF}
                  disabled={isGeneratingPdf || album?.status !== 'published'}
                >
                  {isGeneratingPdf ? 'Generating...' : 'Download PDF'}
                </button>
                {album?.status !== 'published' && (
                  <span style={styles.lockedBadge}>Locked</span>
                )}
              </div>
              
              <div style={styles.buttonWrapper}>
                <button 
                  style={{
                    ...styles.button, 
                    ...styles.primaryButton, 
                    backgroundColor: album?.status === 'published' ? '#2196f3' : '#ccc',
                    ...(album?.status !== 'published' ? styles.disabledButton : {})
                  }}
                  onClick={handleGenerateShareableLink}
                  disabled={isGeneratingShareLink || album?.status !== 'published'}
                >
                  {isGeneratingShareLink ? 'Generating...' : 'Create Share Link'}
                </button>
                {album?.status !== 'published' && (
                  <span style={styles.lockedBadge}>Locked</span>
                )}
              </div>
              
              {album?.status === 'draft' && (
                <button 
                  style={{...styles.button, ...styles.secondaryButton}} 
                  onClick={handleEditAlbum}
                >
                  Edit Album
                </button>
              )}
              
              {album?.status === 'draft' && (
                <button 
                  style={{...styles.button, ...styles.warningButton}} 
                  onClick={handlePublishAlbum}
                  disabled={isPublishing}
                >
                  {publishConfirm 
                    ? 'Confirm Publish' 
                    : isPublishing ? 'Publishing...' : 'Publish Album'}
                </button>
              )}
              
              <button 
                style={{...styles.button, ...styles.dangerButton}} 
                onClick={handleDeleteAlbum}
                disabled={isDeleting}
              >
                {deleteConfirm 
                  ? 'Confirm Delete' 
                  : isDeleting ? 'Deleting...' : 'Delete Album'}
              </button>
            </div>

            {shareableLink && (
              <div style={styles.shareContainer}>
                <h3 style={{ marginTop: '0' }}>Share Your Album</h3>
                <p>Anyone with this link can view your album:</p>
                <input
                  type="text"
                  value={shareableLink}
                  readOnly
                  style={styles.linkInput}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button style={styles.copyButton} onClick={handleCopyShareLink}>
                  Copy Link
                </button>
              </div>
            )}
            
            {album?.status === 'draft' && (
              <div style={{
                marginTop: '15px',
                padding: '10px',
                backgroundColor: '#fff3e0',
                borderRadius: '4px',
                fontSize: '14px',
                color: '#e65100'
              }}>
                <p>This album is in draft status. Publish it to enable PDF download and sharing options.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default AlbumDetailsPage; 