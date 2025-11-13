/**
 * Gallery Tab Component
 * 
 * This component displays all event photos uploaded by users in a grid layout.
 * It fetches image posts from Firestore and presents them in a responsive grid
 * with hover effects and click-to-expand functionality.
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Post } from '@/components/liveFeed/types';
import { styles } from '../styles';

interface GalleryTabProps {
  eventId: string;
}

const GalleryTab: React.FC<GalleryTabProps> = ({ eventId }) => {
  const [imagePosts, setImagePosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<Post | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [photoToDelete, setPhotoToDelete] = useState<Post | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [photoToHide, setPhotoToHide] = useState<Post | null>(null);
  const [isTogglingHide, setIsTogglingHide] = useState(false);
  const [publicGalleryUrl, setPublicGalleryUrl] = useState<string>('');
  
  const PHOTOS_PER_PAGE = 9;

  // Fetch image posts from Firestore
  useEffect(() => {
    if (!eventId) return;

    try {
      const postsRef = collection(db, 'posts');
      const postsQuery = query(
        postsRef,
        where('eventId', '==', eventId),
        where('type', '==', 'image'),
        where('status', 'in', ['approved', 'hidden']), // Show both approved and hidden images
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
        // console.error("Error fetching image posts:", error);
        setError('Failed to load gallery images');
        setIsLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      // console.error("Error in gallery effect:", error);
      setError('Failed to load gallery images');
      setIsLoading(false);
    }
  }, [eventId]);

  // Generate public gallery URL dynamically based on current domain
  useEffect(() => {
    if (eventId && typeof window !== 'undefined') {
      // Always use the current domain, just like the live feed does
      const currentOrigin = window.location.origin;
      setPublicGalleryUrl(`${currentOrigin}/galleries/${eventId}`);
    }
  }, [eventId]);

  // Format timestamp for display
  const formatPostTime = (timestamp: any) => {
    if (!timestamp) return '';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Pagination logic
  const totalPages = Math.ceil(imagePosts.length / PHOTOS_PER_PAGE);
  const startIndex = (currentPage - 1) * PHOTOS_PER_PAGE;
  const endIndex = startIndex + PHOTOS_PER_PAGE;
  const currentPhotos = imagePosts.slice(startIndex, endIndex);

  // Only reset to first page when photos are added (length increases), not when deleted
  useEffect(() => {
    // Only reset if we're on page 1 and photos were added, or if current page is invalid
    const newTotalPages = Math.ceil(imagePosts.length / PHOTOS_PER_PAGE);
    if (currentPage > newTotalPages && newTotalPages > 0) {
      setCurrentPage(newTotalPages);
    }
  }, [imagePosts.length, currentPage]);

  // Pagination handlers
  const goToPage = (page: number) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Delete photo functionality
  const handleDeletePhoto = async (photo: Post) => {
    setIsDeleting(true);
    try {
      // Delete from Cloudflare R2 first
      if (photo.imageUrl) {
        try {
          const deleteResponse = await fetch('/api/r2/delete-image', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageUrl: photo.imageUrl })
          });
          
          if (!deleteResponse.ok) {
            // console.warn('Failed to delete image from Cloudflare, but continuing with Firestore deletion');
          }
        } catch (cloudflareError) {
          // console.warn('Error deleting from Cloudflare:', cloudflareError);
          // Continue with Firestore deletion even if Cloudflare deletion fails
        }
      }
      
      // Delete from Firestore
      await deleteDoc(doc(db, 'posts', photo.id));
      
      // Delete associated eventGuests entry if it exists
      if (photo.eventId && photo.guestId) {
        try {
          const eventGuestDocId = `${photo.eventId}_${photo.guestId}`;
          await deleteDoc(doc(db, 'eventGuests', eventGuestDocId));
        } catch (eventGuestError) {
          // console.warn('Error deleting eventGuests entry:', eventGuestError);
          // Continue even if eventGuests deletion fails (document might not exist)
        }
      }
      
      // Remove from local state
      setImagePosts(prev => {
        const updatedPosts = prev.filter(p => p.id !== photo.id);
        
        // Adjust current page if needed
        const newTotalPages = Math.ceil(updatedPosts.length / PHOTOS_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
          setCurrentPage(newTotalPages);
        }
        
        return updatedPosts;
      });
      
      // Close modal
      setPhotoToDelete(null);
      
    } catch (error) {
      // console.error('Error deleting photo:', error);
      setError('Failed to delete photo');
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmDelete = () => {
    if (photoToDelete) {
      handleDeletePhoto(photoToDelete);
    }
  };

  const cancelDelete = () => {
    setPhotoToDelete(null);
  };

  // Toggle hide/unhide photo functionality
  const handleToggleHidePhoto = async (photo: Post) => {
    setIsTogglingHide(true);
    try {
      const newStatus = photo.status === 'hidden' ? 'approved' : 'hidden';
      await updateDoc(doc(db, 'posts', photo.id), {
        status: newStatus
      });
      
      // Update local state
      setImagePosts(prev => prev.map(p => 
        p.id === photo.id ? { ...p, status: newStatus } : p
      ));
      
      // Close modal
      setPhotoToHide(null);
    } catch (error) {
      // console.error('Error toggling hide status:', error);
      setError('Failed to update photo status');
    } finally {
      setIsTogglingHide(false);
    }
  };

  const confirmToggleHide = () => {
    if (photoToHide) {
      handleToggleHidePhoto(photoToHide);
    }
  };

  const cancelToggleHide = () => {
    setPhotoToHide(null);
  };

  // Open public gallery in new tab
  const openPublicGallery = () => {
    if (publicGalleryUrl) {
      window.open(publicGalleryUrl, '_blank');
    }
  };

  // Copy public gallery URL to clipboard
  const copyPublicUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicGalleryUrl);
      alert('כתובת הגלריה הועתקה ללוח!');
    } catch (err) {
      // console.error('Failed to copy URL:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = publicGalleryUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert('כתובת הגלריה הועתקה ללוח!');
    }
  };

  // Gallery grid styles
  const galleryStyles = {
    container: {
      padding: '20px',
      maxHeight: '70vh',
      overflowY: 'auto' as const,
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '15px',
      marginTop: '20px',
      maxWidth: '800px',
      margin: '20px auto 0 auto',
    },
    imageCard: {
      position: 'relative' as const,
      borderRadius: '8px',
      overflow: 'hidden',
      cursor: 'pointer',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      backgroundColor: '#f5f5f5',
      aspectRatio: '1',
    },
    imageCardHover: {
      transform: 'scale(1.02)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
    image: {
      width: '100%',
      height: '100%',
      objectFit: 'cover' as const,
      display: 'block',
    },
    imageOverlay: {
      position: 'absolute' as const,
      bottom: 0,
      left: 0,
      right: 0,
      background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.7))',
      color: 'white',
      padding: '10px',
      fontSize: '12px',
    },
    authorName: {
      fontWeight: 'bold',
      marginBottom: '2px',
    },
    timestamp: {
      opacity: 0.9,
    },
    emptyState: {
      textAlign: 'center' as const,
      padding: '60px 20px',
      color: '#666',
    },
    emptyIcon: {
      fontSize: '48px',
      marginBottom: '16px',
      opacity: 0.5,
    },
    emptyTitle: {
      fontSize: '18px',
      fontWeight: 'bold',
      marginBottom: '8px',
    },
    emptyDescription: {
      fontSize: '14px',
      lineHeight: '1.5',
    },
    modal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.9)',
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
      borderRadius: '8px',
      overflow: 'hidden',
    },
    modalImage: {
      width: '100%',
      height: 'auto',
      maxHeight: '80vh',
      objectFit: 'contain' as const,
    },
    modalInfo: {
      padding: '20px',
      backgroundColor: 'white',
    },
    modalAuthor: {
      fontSize: '16px',
      fontWeight: 'bold',
      marginBottom: '8px',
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
      top: '10px',
      right: '10px',
      background: 'rgba(0, 0, 0, 0.5)',
      color: 'white',
      border: 'none',
      borderRadius: '50%',
      width: '40px',
      height: '40px',
      cursor: 'pointer',
      fontSize: '20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingState: {
      textAlign: 'center' as const,
      padding: '60px 20px',
      color: '#666',
    },
    errorState: {
      textAlign: 'center' as const,
      padding: '60px 20px',
      color: '#d32f2f',
    },
    pagination: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: '20px',
      gap: '10px',
    },
    paginationButton: {
      padding: '8px 12px',
      border: '1px solid #ddd',
      backgroundColor: 'white',
      borderRadius: '4px',
      cursor: 'pointer',
      fontSize: '14px',
      transition: 'background-color 0.2s ease',
    },
    paginationButtonActive: {
      backgroundColor: '#4CAF50',
      color: 'white',
      borderColor: '#4CAF50',
    },
    paginationButtonDisabled: {
      backgroundColor: '#f5f5f5',
      color: '#ccc',
      cursor: 'not-allowed',
      borderColor: '#e0e0e0',
    },
    paginationInfo: {
      fontSize: '14px',
      color: '#666',
      margin: '0 10px',
    },
    deleteIcon: {
      position: 'absolute' as const,
      top: '8px',
      right: '8px',
      backgroundColor: 'rgba(255, 0, 0, 0.8)',
      color: 'white',
      border: 'none',
      borderRadius: '50%',
      width: '32px',
      height: '32px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      fontSize: '16px',
      opacity: 0,
      transition: 'opacity 0.2s ease',
      zIndex: 10,
    },
    deleteIconVisible: {
      opacity: 1,
    },
    hideIcon: {
      position: 'absolute' as const,
      top: '8px',
      left: '8px',
      backgroundColor: 'rgba(255, 165, 0, 0.8)',
      color: 'white',
      border: 'none',
      borderRadius: '50%',
      width: '32px',
      height: '32px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      fontSize: '16px',
      opacity: 0,
      transition: 'opacity 0.2s ease',
      zIndex: 10,
    },
    hideIconVisible: {
      opacity: 1,
    },
    hiddenBadge: {
      position: 'absolute' as const,
      top: '8px',
      left: '8px',
      backgroundColor: 'rgba(255, 165, 0, 0.9)',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      padding: '4px 8px',
      fontSize: '11px',
      fontWeight: 'bold',
      zIndex: 10,
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
    },
    imageCardHidden: {
      opacity: 0.6,
      filter: 'grayscale(30%)',
    },
    deleteModal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
    },
    deleteModalContent: {
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '30px',
      maxWidth: '400px',
      width: '90%',
      textAlign: 'center' as const,
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    },
    deleteModalTitle: {
      fontSize: '18px',
      fontWeight: 'bold',
      marginBottom: '20px',
      color: '#333',
    },
    deleteModalButtons: {
      display: 'flex',
      gap: '15px',
      justifyContent: 'center',
    },
    deleteModalButton: {
      padding: '12px 24px',
      border: 'none',
      borderRadius: '6px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'background-color 0.2s ease',
    },
    deleteModalButtonYes: {
      backgroundColor: '#dc3545',
      color: 'white',
    },
    deleteModalButtonNo: {
      backgroundColor: '#6c757d',
      color: 'white',
    },
    deleteModalButtonDisabled: {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
    viewGalleryButtonBox: {
      backgroundColor: 'white',
      borderRadius: '8px',
      padding: '20px',
      marginBottom: '20px',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
      textAlign: 'center' as const,
    },
    viewGalleryButton: {
      backgroundColor: '#4CAF50',
      color: 'white',
      border: '2px solid #45a049',
      borderRadius: '8px',
      padding: '14px 32px',
      fontSize: '16px',
      fontWeight: '700',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      boxShadow: '0 2px 6px rgba(76, 175, 80, 0.3)',
      whiteSpace: 'nowrap' as const,
      marginBottom: '15px',
    },
    urlContainer: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      backgroundColor: '#f8f9fa',
      border: '1px solid #ddd',
      borderRadius: '6px',
      padding: '10px 15px',
      maxWidth: '600px',
      margin: '0 auto',
    },
    urlInput: {
      flex: 1,
      border: 'none',
      outline: 'none',
      fontSize: '14px',
      color: '#333',
      backgroundColor: 'transparent',
      textAlign: 'center' as const,
    },
    copyButton: {
      backgroundColor: '#2196F3',
      color: 'white',
      border: 'none',
      borderRadius: '4px',
      padding: '8px 16px',
      fontSize: '13px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'background-color 0.2s ease',
      whiteSpace: 'nowrap' as const,
    },
    galleryInfoBox: {
      backgroundColor: 'white',
      borderRadius: '8px',
      padding: '20px',
      marginBottom: '20px',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
      textAlign: 'right' as const,
    },
    galleryTitle: {
      fontSize: '18px',
      fontWeight: 'bold',
      margin: 0,
      marginBottom: '12px',
      textAlign: 'right' as const,
    },
    galleryDescription: {
      fontSize: '14px',
      color: '#666',
      marginBottom: '12px',
      textAlign: 'right' as const,
      lineHeight: '1.5',
    },
    galleryStats: {
      fontSize: '14px',
      color: '#666',
      textAlign: 'right' as const,
    },
  };

  if (isLoading) {
    return (
      <div style={galleryStyles.loadingState}>
        <div style={galleryStyles.emptyIcon}>📸</div>
        <div>Loading gallery...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={galleryStyles.errorState}>
        <div style={galleryStyles.emptyIcon}>⚠️</div>
        <div style={galleryStyles.emptyTitle}>Error Loading Gallery</div>
        <div style={galleryStyles.emptyDescription}>{error}</div>
      </div>
    );
  }

  if (imagePosts.length === 0) {
    return (
      <div style={galleryStyles.emptyState}>
        <div style={galleryStyles.emptyIcon}>📷</div>
        <div style={galleryStyles.emptyTitle}>No Photos Yet</div>
        <div style={galleryStyles.emptyDescription}>
          Photos uploaded by event attendees will appear here once they're approved.
        </div>
      </div>
    );
  }

  return (
    <div style={galleryStyles.container}>
      {/* View Gallery Button and URL */}
      {publicGalleryUrl && (
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <button
            style={galleryStyles.viewGalleryButton}
            onClick={openPublicGallery}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#45a049';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(76, 175, 80, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#4CAF50';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 6px rgba(76, 175, 80, 0.3)';
            }}
          >
            <span style={{ fontSize: '18px' }}>🌐</span>
            <span>צפיה בגלריה</span>
          </button>
          
          <div style={galleryStyles.urlContainer}>
            <input
              type="text"
              value={publicGalleryUrl}
              readOnly
              style={galleryStyles.urlInput}
            />
            <button
              style={galleryStyles.copyButton}
              onClick={copyPublicUrl}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#1976D2';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#2196F3';
              }}
            >
              📋 העתק
            </button>
          </div>
        </div>
      )}

      {/* Gallery Info Box */}
      <div style={galleryStyles.galleryInfoBox}>
        <h3 style={galleryStyles.galleryTitle}>
          גלריית האירוע ({imagePosts.length} תמונ{imagePosts.length !== 1 ? 'ות' : 'ה'})
        </h3>
        
        <p style={galleryStyles.galleryDescription}>
          כאן תוכלו לצפות, להסתיר ולמחוק תמונות שהועלו לדף האירוע שלכם
        </p>
        
        {totalPages > 1 && (
          <div style={galleryStyles.galleryStats}>
            מציג {startIndex + 1}-{Math.min(endIndex, imagePosts.length)} מתוך {imagePosts.length}
          </div>
        )}
      </div>

      <div style={galleryStyles.grid}>
        {currentPhotos.map((post) => {
          const isHidden = post.status === 'hidden';
          return (
            <div
              key={post.id}
              style={{
                ...galleryStyles.imageCard,
                ...(isHidden ? galleryStyles.imageCardHidden : {})
              }}
              onMouseEnter={(e) => {
                Object.assign(e.currentTarget.style, galleryStyles.imageCardHover);
                // Show delete and hide icons on hover
                const deleteIcon = e.currentTarget.querySelector('[data-delete-icon]') as HTMLElement;
                const hideIcon = e.currentTarget.querySelector('[data-hide-icon]') as HTMLElement;
                if (deleteIcon) {
                  Object.assign(deleteIcon.style, galleryStyles.deleteIconVisible);
                }
                if (hideIcon && !isHidden) {
                  Object.assign(hideIcon.style, galleryStyles.hideIconVisible);
                }
              }}
              onMouseLeave={(e) => {
                Object.assign(e.currentTarget.style, {
                  ...galleryStyles.imageCard,
                  ...(isHidden ? galleryStyles.imageCardHidden : {})
                });
                // Hide delete and hide icons on mouse leave
                const deleteIcon = e.currentTarget.querySelector('[data-delete-icon]') as HTMLElement;
                const hideIcon = e.currentTarget.querySelector('[data-hide-icon]') as HTMLElement;
                if (deleteIcon) {
                  Object.assign(deleteIcon.style, galleryStyles.deleteIcon);
                }
                if (hideIcon) {
                  Object.assign(hideIcon.style, galleryStyles.hideIcon);
                }
              }}
            >
              <img
                src={post.imageUrl}
                alt={`Photo by ${post.guestName}`}
                style={galleryStyles.image}
                loading="lazy"
                onClick={() => setSelectedImage(post)}
              />
              {isHidden && (
                <div style={galleryStyles.hiddenBadge}>
                  👁️‍🗨️ מוסתר
                </div>
              )}
              <button
                data-delete-icon
                style={galleryStyles.deleteIcon}
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoToDelete(post);
                }}
                title="Delete photo"
              >
                🗑️
              </button>
              {!isHidden && (
                <button
                  data-hide-icon
                  style={galleryStyles.hideIcon}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhotoToHide(post);
                  }}
                  title="Hide photo"
                >
                  👁️‍🗨️
                </button>
              )}
              {isHidden && (
                <button
                  data-hide-icon
                  style={{
                    ...galleryStyles.hideIcon,
                    ...galleryStyles.hideIconVisible,
                    backgroundColor: 'rgba(76, 175, 80, 0.8)',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhotoToHide(post);
                  }}
                  title="Unhide photo"
                >
                  👁️
                </button>
              )}
              <div style={galleryStyles.imageOverlay}>
                <div style={galleryStyles.authorName}>{post.guestName}</div>
                <div style={galleryStyles.timestamp}>
                  {formatPostTime(post.createdAt)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div style={galleryStyles.pagination}>
          <button
            style={{
              ...galleryStyles.paginationButton,
              ...(currentPage === 1 ? galleryStyles.paginationButtonDisabled : {})
            }}
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
          >
            ← Previous
          </button>
          
          <div style={galleryStyles.paginationInfo}>
            Page {currentPage} of {totalPages}
          </div>
          
          {/* Page numbers */}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
            // Show first page, last page, current page, and pages around current page
            const shouldShow = 
              page === 1 || 
              page === totalPages || 
              Math.abs(page - currentPage) <= 1;
            
            if (!shouldShow) {
              // Show ellipsis for gaps
              if (page === 2 && currentPage > 3) {
                return <span key={`ellipsis-start`} style={{ margin: '0 5px' }}>...</span>;
              }
              if (page === totalPages - 1 && currentPage < totalPages - 2) {
                return <span key={`ellipsis-end`} style={{ margin: '0 5px' }}>...</span>;
              }
              return null;
            }
            
            return (
              <button
                key={page}
                style={{
                  ...galleryStyles.paginationButton,
                  ...(page === currentPage ? galleryStyles.paginationButtonActive : {})
                }}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            );
          })}
          
          <button
            style={{
              ...galleryStyles.paginationButton,
              ...(currentPage === totalPages ? galleryStyles.paginationButtonDisabled : {})
            }}
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
          >
            Next →
          </button>
        </div>
      )}

      {/* Modal for expanded image view */}
      {selectedImage && (
        <div
          style={galleryStyles.modal}
          onClick={() => setSelectedImage(null)}
        >
          <div
            style={galleryStyles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              style={galleryStyles.closeButton}
              onClick={() => setSelectedImage(null)}
              aria-label="Close image"
            >
              ×
            </button>
            <img
              src={selectedImage.imageUrl}
              alt={`Photo by ${selectedImage.guestName}`}
              style={galleryStyles.modalImage}
            />
            <div style={galleryStyles.modalInfo}>
              <div style={galleryStyles.modalAuthor}>
                📸 {selectedImage.guestName}
              </div>
              <div style={galleryStyles.modalTimestamp}>
                {formatPostTime(selectedImage.createdAt)}
              </div>
              {selectedImage.content && (
                <div style={galleryStyles.modalContentText}>
                  {selectedImage.content}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {photoToDelete && (
        <div style={galleryStyles.deleteModal}>
          <div style={galleryStyles.deleteModalContent}>
            <div style={galleryStyles.deleteModalTitle}>
              האם תרצה למחוק את התמונה?
            </div>
            <div style={galleryStyles.deleteModalButtons}>
              <button
                style={{
                  ...galleryStyles.deleteModalButton,
                  ...galleryStyles.deleteModalButtonYes,
                  ...(isDeleting ? galleryStyles.deleteModalButtonDisabled : {})
                }}
                onClick={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'מוחק...' : 'כן'}
              </button>
              <button
                style={{
                  ...galleryStyles.deleteModalButton,
                  ...galleryStyles.deleteModalButtonNo
                }}
                onClick={cancelDelete}
                disabled={isDeleting}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hide/Unhide Confirmation Modal */}
      {photoToHide && (
        <div style={galleryStyles.deleteModal}>
          <div style={galleryStyles.deleteModalContent}>
            <div style={galleryStyles.deleteModalTitle}>
              {photoToHide.status === 'hidden' 
                ? 'האם תרצה להציג את התמונה בלוח הזמנים?'
                : 'האם תרצה להסתיר את התמונה מלוח הזמנים?'}
            </div>
            <div style={galleryStyles.deleteModalButtons}>
              <button
                style={{
                  ...galleryStyles.deleteModalButton,
                  ...galleryStyles.deleteModalButtonYes,
                  backgroundColor: photoToHide.status === 'hidden' ? '#4CAF50' : '#ff9800',
                  ...(isTogglingHide ? galleryStyles.deleteModalButtonDisabled : {})
                }}
                onClick={confirmToggleHide}
                disabled={isTogglingHide}
              >
                {isTogglingHide ? 'מעדכן...' : 'כן'}
              </button>
              <button
                style={{
                  ...galleryStyles.deleteModalButton,
                  ...galleryStyles.deleteModalButtonNo
                }}
                onClick={cancelToggleHide}
                disabled={isTogglingHide}
              >
                לא
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryTab;
