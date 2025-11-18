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
import { Post } from '@/features/live-feed';
import { GalleryHeader } from './components/GalleryHeader';
import { GalleryInfo } from './components/GalleryInfo';
import { GalleryGrid } from './components/GalleryGrid';
import { GalleryPagination } from './components/GalleryPagination';
import { ImageModal } from './components/ImageModal';
import { ConfirmationModals } from './components/ConfirmationModals';
import { containerStyle, emptyStateStyle, emptyIconStyle, emptyTitleStyle, emptyDescriptionStyle, loadingStateStyle, errorStateStyle } from './styles';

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
        where('status', 'in', ['approved', 'hidden']),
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
        setError('Failed to load gallery images');
        setIsLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      setError('Failed to load gallery images');
      setIsLoading(false);
    }
  }, [eventId]);

  // Generate public gallery URL dynamically based on current domain
  useEffect(() => {
    if (eventId && typeof window !== 'undefined') {
      const currentOrigin = window.location.origin;
      setPublicGalleryUrl(`${currentOrigin}/galleries/${eventId}`);
    }
  }, [eventId]);

  // Pagination logic
  const totalPages = Math.ceil(imagePosts.length / PHOTOS_PER_PAGE);
  const startIndex = (currentPage - 1) * PHOTOS_PER_PAGE;
  const endIndex = startIndex + PHOTOS_PER_PAGE;
  const currentPhotos = imagePosts.slice(startIndex, endIndex);

  // Only reset to first page when photos are added (length increases), not when deleted
  useEffect(() => {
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
        }
      }
      
      await deleteDoc(doc(db, 'posts', photo.id));
      
      if (photo.eventId && photo.guestId) {
        try {
          const eventGuestDocId = `${photo.eventId}_${photo.guestId}`;
          await deleteDoc(doc(db, 'eventGuests', eventGuestDocId));
        } catch (eventGuestError) {
          // console.warn('Error deleting eventGuests entry:', eventGuestError);
        }
      }
      
      setImagePosts(prev => {
        const updatedPosts = prev.filter(p => p.id !== photo.id);
        const newTotalPages = Math.ceil(updatedPosts.length / PHOTOS_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
          setCurrentPage(newTotalPages);
        }
        return updatedPosts;
      });
      
      setPhotoToDelete(null);
    } catch (error) {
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
      
      setImagePosts(prev => prev.map(p => 
        p.id === photo.id ? { ...p, status: newStatus } : p
      ));
      
      setPhotoToHide(null);
    } catch (error) {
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
      const textArea = document.createElement('textarea');
      textArea.value = publicGalleryUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert('כתובת הגלריה הועתקה ללוח!');
    }
  };

  if (isLoading) {
    return (
      <div style={loadingStateStyle}>
        <div style={emptyIconStyle}>📸</div>
        <div>Loading gallery...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={errorStateStyle}>
        <div style={emptyIconStyle}>⚠️</div>
        <div style={emptyTitleStyle}>Error Loading Gallery</div>
        <div style={emptyDescriptionStyle}>{error}</div>
      </div>
    );
  }

  if (imagePosts.length === 0) {
    return (
      <div style={emptyStateStyle}>
        <div style={emptyIconStyle}>📷</div>
        <div style={emptyTitleStyle}>No Photos Yet</div>
        <div style={emptyDescriptionStyle}>
          Photos uploaded by event attendees will appear here once they're approved.
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <GalleryHeader
        publicGalleryUrl={publicGalleryUrl}
        onOpenGallery={openPublicGallery}
        onCopyUrl={copyPublicUrl}
      />
      <GalleryInfo
        imagePosts={imagePosts}
        totalPages={totalPages}
        startIndex={startIndex}
        endIndex={endIndex}
      />
      <GalleryGrid
        photos={currentPhotos}
        onImageClick={setSelectedImage}
        onDeleteClick={setPhotoToDelete}
        onHideClick={setPhotoToHide}
      />
      <GalleryPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={goToPage}
        onPrevious={goToPreviousPage}
        onNext={goToNextPage}
      />
      <ImageModal
        post={selectedImage}
        onClose={() => setSelectedImage(null)}
      />
      <ConfirmationModals
        photoToDelete={photoToDelete}
        photoToHide={photoToHide}
        isDeleting={isDeleting}
        isTogglingHide={isTogglingHide}
        onConfirmDelete={confirmDelete}
        onCancelDelete={cancelDelete}
        onConfirmToggleHide={confirmToggleHide}
        onCancelToggleHide={cancelToggleHide}
      />
    </div>
  );
};

export default GalleryTab;
