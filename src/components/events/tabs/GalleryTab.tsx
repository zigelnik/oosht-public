/**
 * Gallery Tab Component
 * 
 * This component displays all event photos uploaded by users in a grid layout.
 * It fetches image posts from Firestore and presents them in a responsive grid
 * with hover effects and click-to-expand functionality.
 */

import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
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
      console.error("Error in gallery effect:", error);
      setError('Failed to load gallery images');
      setIsLoading(false);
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

  // Reset to first page when photos change
  useEffect(() => {
    setCurrentPage(1);
  }, [imagePosts.length]);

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
    modalContent: {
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
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
          Event Gallery ({imagePosts.length} photo{imagePosts.length !== 1 ? 's' : ''})
        </h3>
        <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: '#666' }}>
          Photos uploaded by event attendees
          {totalPages > 1 && (
            <span style={{ marginLeft: '10px' }}>
              • Showing {startIndex + 1}-{Math.min(endIndex, imagePosts.length)} of {imagePosts.length}
            </span>
          )}
        </p>
      </div>

      <div style={galleryStyles.grid}>
        {currentPhotos.map((post) => (
          <div
            key={post.id}
            style={galleryStyles.imageCard}
            onClick={() => setSelectedImage(post)}
            onMouseEnter={(e) => {
              Object.assign(e.currentTarget.style, galleryStyles.imageCardHover);
            }}
            onMouseLeave={(e) => {
              Object.assign(e.currentTarget.style, galleryStyles.imageCard);
            }}
          >
            <img
              src={post.imageUrl}
              alt={`Photo by ${post.guestName}`}
              style={galleryStyles.image}
              loading="lazy"
            />
            <div style={galleryStyles.imageOverlay}>
              <div style={galleryStyles.authorName}>{post.guestName}</div>
              <div style={galleryStyles.timestamp}>
                {formatPostTime(post.createdAt)}
              </div>
            </div>
          </div>
        ))}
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
                <div style={galleryStyles.modalContent}>
                  {selectedImage.content}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GalleryTab;
