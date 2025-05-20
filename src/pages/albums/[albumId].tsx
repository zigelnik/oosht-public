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
    coverTexture?: string;
    coverBorder?: string;
    coverShadow?: string;
    coverImageUrl?: string;
  };
  pages: Array<{
    id?: string;
    pageNumber: number;
    photos: Array<{
      id: string;
      position: string;
    }>;
    layout?: string;
    backgroundColor?: string;
    borderStyle?: string;
    photoSizePositions?: {
      [key: string]: {
        x: number;
        y: number;
        width: number;
        height: number;
        rotation: number;
        zIndex: number;
      }
    };
  }>;
  exportUrls?: {
    pdf?: string;
    flipbook?: string;
  };
  ownerId: string;
  sharedId?: string;
  isPubliclyShared?: boolean;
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

  // Helper function to preload images - will be used before PDF generation
  const preloadImages = async (photoIds: string[]) => {
    // Create batches of 5 images to avoid overloading
    const batchSize = 5;
    const preloadedImages: { [key: string]: string } = {};
    
    for (let i = 0; i < photoIds.length; i += batchSize) {
      const batch = photoIds.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (photoId) => {
          try {
            const photoDoc = await getDoc(doc(db, 'posts', photoId));
            if (photoDoc.exists()) {
              preloadedImages[photoId] = photoDoc.data().imageData;
            }
          } catch (err) {
            console.error(`Error preloading image ${photoId}:`, err);
          }
        })
      );
    }
    
    return preloadedImages;
  };

  // Helper function to add an image to PDF with custom positioning and rotation
  const addImageToPDFWithCustomPosition = (pdf: any, img: HTMLImageElement, page: any, photoId: string, 
    baseX: number, baseY: number, baseWidth: number, baseHeight: number) => {
    
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    // Check if we have custom positioning data for this photo
    const customPos = page.photoSizePositions && page.photoSizePositions[photoId];
    
    if (customPos) {
      // If we have custom positioning data, use it to position and size the image
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();
      
      // Calculate position based on percentages
      const x = (customPos.x / 100) * width;
      const y = (customPos.y / 100) * height;
      
      // Calculate size based on percentages
      const photoWidth = (customPos.width / 100) * width;
      const photoHeight = (customPos.height / 100) * height;
      
      // Calculate the aspect ratio
      const ratio = Math.min(photoWidth / imgWidth, photoHeight / imgHeight);
      
      // Calculate new dimensions maintaining aspect ratio
      const newWidth = imgWidth * ratio;
      const newHeight = imgHeight * ratio;
      
      // Center image at the specified position - this is for the custom position case
      // We need x,y values for the center calculation
      const centerX = x - (newWidth / 2);
      const centerY = y - (newHeight / 2);
      
      // Handle rotation if specified
      if (customPos.rotation && customPos.rotation !== 0) {
        try {
          // Attempt to use the standard approach if available
          if (typeof pdf.save === 'function' && 
              typeof pdf.rotate === 'function' && 
              typeof pdf.restore === 'function') {
            
            // Convert degrees to radians
            const rotationRadians = (customPos.rotation * Math.PI) / 180;
            
            // Save state, translate, rotate, draw, restore
            pdf.save();
            
            // Manually use transformation commands in a safer way
            // Move to the point where we want to center the image
            pdf.moveTo(x, y);
            
            // Apply rotation and draw the image
            pdf.rotate(rotationRadians * 57.2958); // Convert back to degrees for jsPDF
            pdf.addImage(img, 'JPEG', -newWidth/2, -newHeight/2, newWidth, newHeight);
            
            // Restore the state
            pdf.restore();
          } else {
            // Alternative fallback - No rotation, but correct position
            console.warn("Rotation not supported in this jsPDF version - skipping rotation");
            pdf.addImage(img, 'JPEG', centerX, centerY, newWidth, newHeight);
          }
        } catch (error) {
          // Last resort fallback if rotation causes errors
          console.error("Error applying rotation in PDF:", error);
          pdf.addImage(img, 'JPEG', centerX, centerY, newWidth, newHeight);
        }
      } else {
        // Add image without rotation
        pdf.addImage(img, 'JPEG', centerX, centerY, newWidth, newHeight);
      }
    } else {
      // Default positioning (original behavior)
      // Calculate the aspect ratio
      const ratio = Math.min(baseWidth / imgWidth, baseHeight / imgHeight);
      
      // Calculate new dimensions maintaining aspect ratio
      const newWidth = imgWidth * ratio;
      const newHeight = imgHeight * ratio;
      
      // Center image in the allocated space
      const centerX = baseX + (baseWidth - newWidth) / 2;
      const centerY = baseY + (baseHeight - newHeight) / 2;
      
      // Add image to PDF
      pdf.addImage(img, 'JPEG', centerX, centerY, newWidth, newHeight);
    }
  };

  const handleGeneratePDF = async () => {
    if (!album) return;
    
    setIsGeneratingPdf(true);
    try {
      // Set up progress indication
      const statusElement = document.createElement('div');
      statusElement.style.position = 'fixed';
      statusElement.style.top = '50%';
      statusElement.style.left = '50%';
      statusElement.style.transform = 'translate(-50%, -50%)';
      statusElement.style.background = 'white';
      statusElement.style.padding = '20px';
      statusElement.style.borderRadius = '8px';
      statusElement.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
      statusElement.style.zIndex = '1000';
      statusElement.innerText = 'Preparing images...';
      document.body.appendChild(statusElement);
      
      // Extract all photo IDs that will be needed
      const photoIds = new Set<string>();
      album.pages.forEach(page => {
        page.photos.forEach(photo => {
          photoIds.add(photo.id);
        });
      });
      
      // Preload all images to avoid doing it page by page
      statusElement.innerText = `Loading ${photoIds.size} images...`;
      const preloadedImages = await preloadImages(Array.from(photoIds));
      
      // Create new PDF document
      statusElement.innerText = 'Generating PDF...';
      const pdf = new jsPDF('landscape', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = pdf.internal.pageSize.getHeight();

      // Add cover page
      pdf.setFillColor(album.designSettings.color.replace('#', ''));
      pdf.rect(0, 0, width, height, 'F');
      
      // Check if there's a custom cover image
      if (album.designSettings.coverImageUrl) {
        statusElement.innerText = 'Loading cover image...';
        try {
          // Load the cover image
          const coverImg = await loadImageFromBase64(album.designSettings.coverImageUrl);
          
          // Calculate the aspect ratio to fit the image to the page
          const imgRatio = Math.min(width / coverImg.width, height / coverImg.height);
          const imgWidth = coverImg.width * imgRatio;
          const imgHeight = coverImg.height * imgRatio;
          
          // Center the image on the page
          const imgX = (width - imgWidth) / 2;
          const imgY = (height - imgHeight) / 2;
          
          // Add the cover image
          pdf.addImage(coverImg, 'JPEG', imgX, imgY, imgWidth, imgHeight);
          
          // Add a semi-transparent overlay for text readability
          try {
            // Create a white rectangle with partial transparency
            // Using hex string format which is more widely supported
            pdf.setFillColor('#ffffff'); // White color
            pdf.roundedRect(width / 2 - 70, height / 2 - 25, 140, 60, 5, 5, 'F');
          } catch (overlayError) {
            console.warn("Overlay not supported", overlayError);
          }
        } catch (error) {
          console.error('Error loading cover image:', error);
          // Continue with default cover if there was an error
        }
      }
      
      // Add title and subtitle
      pdf.setTextColor(0, 0, 0); // Black text
      pdf.setFont(album.designSettings.font.split(',')[0] || 'helvetica');
      pdf.setFontSize(30);
      pdf.text(album.title, width / 2, height / 2, { align: 'center' });
      pdf.setFontSize(14);
      pdf.text(`Created for ${album.eventName}`, width / 2, height / 2 + 15, { align: 'center' });
      
      // Function to get cached image data or use placeholder
      const getImageData = (photoId: string) => {
        return preloadedImages[photoId] || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
      };
      
      // For each page in the album - with progress updates
      for (let i = 0; i < album.pages.length; i++) {
        statusElement.innerText = `Generating page ${i + 1} of ${album.pages.length}...`;
        
        const page = album.pages[i];
        pdf.addPage();
        
        // Set page background if specified
        if (page.backgroundColor) {
          pdf.setFillColor(page.backgroundColor.replace('#', ''));
          pdf.rect(0, 0, width, height, 'F');
        }
        
        // Get layout details
        const layout = page.layout || album.designSettings.layout;
        
        // Check if the page has custom photo positioning
        if (page.photoSizePositions && Object.keys(page.photoSizePositions).length > 0) {
          statusElement.innerText = `Processing custom layout for page ${i + 1}...`;
          
          // Get all photos that need to be placed with custom positioning
          const photoIds = Object.keys(page.photoSizePositions);
          
          // Create an array to track which photos have been processed
          const processedPhotos = new Set<string>();
          
          // Load all images first in parallel
          const imagePromises = photoIds.map(async (photoId) => {
            try {
              const photo = page.photos.find(p => p.id === photoId);
              if (photo) {
                return {
                  photoId,
                  img: await loadImageFromBase64(getImageData(photoId))
                };
              }
              return null;
            } catch (error) {
              console.error(`Error loading custom image ${photoId}:`, error);
              return null;
            }
          });
          
          // Wait for all images to load
          const loadedImages = (await Promise.all(imagePromises)).filter(result => result !== null);
          
          // Add each image to the PDF with its custom position
          for (const imgData of loadedImages) {
            if (imgData) {
              const { photoId, img } = imgData;
              statusElement.innerText = `Adding custom positioned photo ${photoId} to page ${i + 1}...`;
              
              try {
                // Get custom position data
                const customPos = page.photoSizePositions[photoId];
                if (!customPos) continue;
                
                // Add a small delay between images to prevent overwriting
                await new Promise(resolve => setTimeout(resolve, 50));
                
                // Add the image with custom positioning
                addImageToPDFWithCustomPosition(pdf, img, page, photoId, 0, 0, 0, 0);
                
                // Mark as processed
                processedPhotos.add(photoId);
              } catch (err) {
                console.error(`Error adding custom positioned image ${photoId}:`, err);
              }
            }
          }
          
          // Log a warning if any photos weren't processed
          const unprocessedPhotos = photoIds.filter(id => !processedPhotos.has(id));
          if (unprocessedPhotos.length > 0) {
            console.warn(`Warning: ${unprocessedPhotos.length} photos were not processed on page ${i + 1}:`, unprocessedPhotos);
          }
        } 
        // Use standard layouts if no custom positioning
        else {
          // Add photos based on page layout
          switch(layout) {
            case 'twoPerPage':
              // Two photos side by side
              const leftPhoto = page.photos.find(p => p.position === 'left' || p.position === 'photo1');
              const rightPhoto = page.photos.find(p => p.position === 'right' || p.position === 'photo2');
              
              // Load all images first to avoid async issues
              const leftImg = leftPhoto ? await loadImageFromBase64(getImageData(leftPhoto.id)) : null;
              const rightImg = rightPhoto ? await loadImageFromBase64(getImageData(rightPhoto.id)) : null;
              
              // Add images to PDF in sequence
              if (leftImg && leftPhoto) {
                statusElement.innerText = `Adding left photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, leftImg, page, leftPhoto.id, 20, 30, width/2 - 30, height - 60);
              }
              
              if (rightImg && rightPhoto) {
                statusElement.innerText = `Adding right photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, rightImg, page, rightPhoto.id, width/2 + 10, 30, width/2 - 30, height - 60);
              }
              break;
              
            case 'threePerPage':
              // One large photo with two smaller ones
              const mainPhoto = page.photos.find(p => p.position === 'main' || p.position === 'photo1');
              const smallPhoto1 = page.photos.find(p => p.position === 'topRight' || p.position === 'photo2');
              const smallPhoto2 = page.photos.find(p => p.position === 'bottomRight' || p.position === 'photo3');
              
              // Load all images first
              const mainImg = mainPhoto ? await loadImageFromBase64(getImageData(mainPhoto.id)) : null;
              const small1Img = smallPhoto1 ? await loadImageFromBase64(getImageData(smallPhoto1.id)) : null;
              const small2Img = smallPhoto2 ? await loadImageFromBase64(getImageData(smallPhoto2.id)) : null;
              
              // Add images to PDF in sequence
              if (mainImg && mainPhoto) {
                statusElement.innerText = `Adding main photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, mainImg, page, mainPhoto.id, 20, 30, width * 0.55, height - 60);
              }
              
              if (small1Img && smallPhoto1) {
                statusElement.innerText = `Adding top-right photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, small1Img, page, smallPhoto1.id, width * 0.6 + 10, 30, width * 0.35 - 20, (height - 70) / 2);
              }
              
              if (small2Img && smallPhoto2) {
                statusElement.innerText = `Adding bottom-right photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, small2Img, page, smallPhoto2.id, width * 0.6 + 10, height/2 + 5, width * 0.35 - 20, (height - 70) / 2);
              }
              break;
              
            case 'fourGrid':
              // Four photos in a grid
              const topLeft = page.photos.find(p => p.position === 'topLeft' || p.position === 'photo1');
              const topRight = page.photos.find(p => p.position === 'topRight' || p.position === 'photo2');
              const bottomLeft = page.photos.find(p => p.position === 'bottomLeft' || p.position === 'photo3');
              const bottomRight = page.photos.find(p => p.position === 'bottomRight' || p.position === 'photo4');
              
              // Load all images first
              const tlImg = topLeft ? await loadImageFromBase64(getImageData(topLeft.id)) : null;
              const trImg = topRight ? await loadImageFromBase64(getImageData(topRight.id)) : null;
              const blImg = bottomLeft ? await loadImageFromBase64(getImageData(bottomLeft.id)) : null;
              const brImg = bottomRight ? await loadImageFromBase64(getImageData(bottomRight.id)) : null;
              
              // Add each image to the PDF
              if (tlImg && topLeft) {
                statusElement.innerText = `Adding top-left photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, tlImg, page, topLeft.id, 20, 30, width/2 - 30, height/2 - 40);
              }
              
              if (trImg && topRight) {
                statusElement.innerText = `Adding top-right photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, trImg, page, topRight.id, width/2 + 10, 30, width/2 - 30, height/2 - 40);
              }
              
              if (blImg && bottomLeft) {
                statusElement.innerText = `Adding bottom-left photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, blImg, page, bottomLeft.id, 20, height/2 + 5, width/2 - 30, height/2 - 40);
              }
              
              if (brImg && bottomRight) {
                statusElement.innerText = `Adding bottom-right photo to page ${i + 1}...`;
                addImageToPDFWithCustomPosition(pdf, brImg, page, bottomRight.id, width/2 + 10, height/2 + 5, width/2 - 30, height/2 - 40);
              }
              break;
              
            case 'photoStrip':
              // Three photos in a vertical arrangement
              const strip1 = page.photos.find(p => p.position === 'photo1');
              const strip2 = page.photos.find(p => p.position === 'photo2');
              const strip3 = page.photos.find(p => p.position === 'photo3');
              
              statusElement.innerText = `Loading strip photos for page ${i + 1}...`;
              
              // Create array of photos to load
              const stripPhotos = [
                { photo: strip1, id: strip1?.id, position: 'top', 
                  x: width * 0.25, y: 20, w: width * 0.5, h: height/3 - 20 },
                { photo: strip2, id: strip2?.id, position: 'middle', 
                  x: width * 0.25, y: height/3 + 10, w: width * 0.5, h: height/3 - 20 },
                { photo: strip3, id: strip3?.id, position: 'bottom', 
                  x: width * 0.25, y: 2 * height/3, w: width * 0.5, h: height/3 - 20 }
              ].filter(p => p.photo && p.id); // Filter out null/undefined photos
              
              try {
                // Load all strip images in parallel
                await Promise.all(stripPhotos.map(async (stripPhoto) => {
                  try {
                    statusElement.innerText = `Loading ${stripPhoto.position} strip photo for page ${i + 1}...`;
                    const img = await loadImageFromBase64(getImageData(stripPhoto.id!));
                    
                    // Add small delay to prevent rendering conflicts
                    await new Promise(resolve => setTimeout(resolve, 30));
                    
                    // Add image to PDF
                    statusElement.innerText = `Adding ${stripPhoto.position} strip photo to page ${i + 1}...`;
                    addImageToPDFWithCustomPosition(
                      pdf, img, page, stripPhoto.id!, 
                      stripPhoto.x, stripPhoto.y, stripPhoto.w, stripPhoto.h
                    );
                  } catch (err) {
                    console.error(`Error adding ${stripPhoto.position} strip photo to page ${i + 1}:`, err);
                  }
                }));
              } catch (stripError) {
                console.error(`Error processing strip photos for page ${i + 1}:`, stripError);
              }
              break;
              
            case 'polaroidScatter':
              // Four photos arranged like scattered polaroids
              const polaroid1 = page.photos.find(p => p.position === 'photo1');
              const polaroid2 = page.photos.find(p => p.position === 'photo2');
              const polaroid3 = page.photos.find(p => p.position === 'photo3');
              const polaroid4 = page.photos.find(p => p.position === 'photo4');
              
              statusElement.innerText = `Loading polaroid photos for page ${i + 1}...`;
              
              // Create array of polaroid photos to load
              const polaroidPhotos = [
                { photo: polaroid1, id: polaroid1?.id, position: '1', 
                  x: 40, y: 40, w: width * 0.35, h: height * 0.35 },
                { photo: polaroid2, id: polaroid2?.id, position: '2', 
                  x: width * 0.55, y: 30, w: width * 0.35, h: height * 0.4 },
                { photo: polaroid3, id: polaroid3?.id, position: '3', 
                  x: 30, y: height * 0.55, w: width * 0.3, h: height * 0.35 },
                { photo: polaroid4, id: polaroid4?.id, position: '4', 
                  x: width * 0.6, y: height * 0.55, w: width * 0.3, h: height * 0.35 }
              ].filter(p => p.photo && p.id); // Filter out null/undefined photos
              
              try {
                // Load all polaroid images in parallel
                await Promise.all(polaroidPhotos.map(async (polPhoto, index) => {
                  try {
                    statusElement.innerText = `Loading polaroid ${polPhoto.position} for page ${i + 1}...`;
                    const img = await loadImageFromBase64(getImageData(polPhoto.id!));
                    
                    // Add small delay to prevent rendering conflicts, stagger by index
                    await new Promise(resolve => setTimeout(resolve, 30 * (index + 1)));
                    
                    // Add image to PDF
                    statusElement.innerText = `Adding polaroid ${polPhoto.position} to page ${i + 1}...`;
                    addImageToPDFWithCustomPosition(
                      pdf, img, page, polPhoto.id!, 
                      polPhoto.x, polPhoto.y, polPhoto.w, polPhoto.h
                    );
                  } catch (err) {
                    console.error(`Error adding polaroid ${polPhoto.position} to page ${i + 1}:`, err);
                  }
                }));
              } catch (polaroidError) {
                console.error(`Error processing polaroid photos for page ${i + 1}:`, polaroidError);
              }
              break;
              
            case 'singleFullPage':
            default:
              // One photo per page, centered
              if (page.photos.length > 0) {
                const photo = page.photos[0];
                statusElement.innerText = `Adding photo to page ${i + 1}...`;
                // Load and add the image
                try {
                  const img = await loadImageFromBase64(getImageData(photo.id));
                  addImageToPDFWithCustomPosition(pdf, img, page, photo.id, 20, 20, width - 40, height - 40);
                } catch (photoError) {
                  console.error(`Error adding photo to page ${i + 1}:`, photoError);
                }
              }
          }
        }
        
        // Page number
        pdf.setTextColor(100, 100, 100);
        pdf.setFontSize(10);
        pdf.text(`Page ${i + 1}`, width / 2, height - 10, { align: 'center' });
      }
      
      // Remove status element
      document.body.removeChild(statusElement);
      
      // Save the PDF
      pdf.save(`${album.title}.pdf`);
      setIsGeneratingPdf(false);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      setError('There was an error generating the PDF. Please try again.');
      setIsGeneratingPdf(false);
      
      // Make sure to remove status element if there was an error
      const statusElement = document.querySelector('[data-pdf-status]');
      if (statusElement && statusElement.parentNode) {
        statusElement.parentNode.removeChild(statusElement);
      }
    }
  };

  // Helper function to load image from base64 for PDF
  const loadImageFromBase64 = (base64: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(e);
      img.src = base64;
    });
  };

  const handleGenerateShareableLink = async () => {
    if (!album) return;
    
    setIsGeneratingShareLink(true);
    try {
      // If we already have a flipbook URL in exportUrls, use that
      if (album.exportUrls?.flipbook) {
        setShareableLink(album.exportUrls.flipbook);
        setIsGeneratingShareLink(false);
        return;
      }
      
      // Generate a shareable link using the current albumId
      const baseUrl = getBaseUrl();
      const shareUrl = `${baseUrl}/shared-albums/${album.id}`;
      
      // Update the album document with the shareable URL
      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, 'albums', album.id), {
        'exportUrls.flipbook': shareUrl,
        // Also update permissions to make this album viewable by anyone with the link
        isPubliclyShared: true,
        lastUpdated: new Date()
      });
      
      // Update local state
      setShareableLink(shareUrl);
      setAlbum({
        ...album,
        exportUrls: {
          ...(album.exportUrls || {}),
          flipbook: shareUrl
        },
        isPubliclyShared: true
      });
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