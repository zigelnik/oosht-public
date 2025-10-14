/**
 * Event Form Management Hook
 * 
 * This hook handles form state and operations for event editing functionality.
 * It provides handlers for form input changes, submissions, and event deletion.
 * By extracting this logic into a hook, we keep the component code clean
 * and focused on rendering rather than logic. It also enables reusing
 * form handling functionality across different components.
 */

import { useState, useRef } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc, deleteDoc, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { useRouter } from 'next/router';
import { EventData, EventFormData } from '@/components/events/types';
import { User } from 'firebase/auth';

export const useEventForm = (
  id: string | string[] | undefined, 
  event: EventData | null, 
  user: User | null,
  setEvent: (event: EventData | null) => void,
  setError: (error: string | null) => void,
  formData: EventFormData,
  setFormData: (formData: EventFormData) => void,
  setIsEditing: (isEditing: boolean) => void
) => {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null) as React.RefObject<HTMLInputElement>;
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null) as React.RefObject<HTMLInputElement>;
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith('designSettings.')) {
      const designSettingName = name.split('.')[1];
      setFormData({
        ...formData,
        designSettings: {
          ...formData.designSettings,
          [designSettingName]: value
        }
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const clearSelectedFiles = () => {
    setLogoFile(null);
    setBackgroundFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (backgroundInputRef.current) backgroundInputRef.current.value = '';
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const fileReader = new FileReader();
      fileReader.onloadend = () => {
        const result = fileReader.result as string;
        if (result) {
          // Set preview in the local component state
          const previewElement = document.createElement('img');
          previewElement.src = result;
        }
      };
      fileReader.readAsDataURL(file);
    }
  };

  const handleBackgroundChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBackgroundFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (result) {
          const previewElement = document.createElement('img');
          previewElement.src = result;
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user || !event) return;
    
    // Validate form data
    if (!formData.name || !formData.date || !formData.type || !formData.location) {
      setError('Please fill out all required fields');
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    try {
      const eventDocRef = doc(db, 'events', id as string);
      
      // If logo/background files are selected, upload to Firebase Storage
      let logoUrl = formData.designSettings.logoUrl;
      let backgroundImageUrl = formData.designSettings.backgroundImageUrl || '';
      if (logoFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `eventLogos/${user.uid}/${Date.now()}_${logoFile.name}`);
        await uploadBytes(storageRef, logoFile);
        logoUrl = await getDownloadURL(storageRef);
      }
      if (backgroundFile) {
        const storage = getStorage();
        const storageRef = ref(storage, `eventBackgrounds/${user.uid}/${Date.now()}_${backgroundFile.name}`);
        await uploadBytes(storageRef, backgroundFile);
        backgroundImageUrl = await getDownloadURL(storageRef);
      }
      
      await updateDoc(eventDocRef, {
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        liveFeedUrl: event.liveFeedUrl,
        moderationEnabled: formData.moderationEnabled || false,
        designSettings: {
          ...formData.designSettings,
          logoUrl,
          backgroundImageUrl
        }
        // Don't update userId or createdAt
      });
      
      // Update local state
      setEvent({
        ...event,
        name: formData.name,
        date: formData.date,
        type: formData.type,
        location: formData.location,
        moderationEnabled: formData.moderationEnabled || false,
        designSettings: {
          ...formData.designSettings,
          logoUrl,
          backgroundImageUrl
        }
      });
      
      setIsEditing(false);
      setLogoFile(null);
      setBackgroundFile(null);
      
    } catch (err: any) {
      console.error('Error updating event:', err);
      setError('Failed to update event');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !user || !window.confirm('Are you sure you want to delete this event?')) return;
    
    setIsDeleting(true);
    
    try {
      const eventId = id as string;
      
      // First, check if there are any posts associated with this event
      const { collection, query, where, getDocs, deleteDoc, doc, getDoc, updateDoc } = await import('firebase/firestore');
      const postsQuery = query(
        collection(db, 'posts'),
        where('eventId', '==', eventId)
      );
      
      const postsSnapshot = await getDocs(postsQuery);
      const postsCount = postsSnapshot.size;
      
      // If there are posts, get confirmation before deleting
      if (postsCount > 0) {
        const confirmDeletePosts = window.confirm(
          `This event has ${postsCount} associated posts that will also be deleted. Do you want to continue?`
        );
        
        if (!confirmDeletePosts) {
          setIsDeleting(false);
          return; // User cancelled deletion
        }
        
        // Delete all posts associated with this event
        const deletionPromises = postsSnapshot.docs.map(postDoc => 
          deleteDoc(doc(db, 'posts', postDoc.id))
        );
        
        await Promise.all(deletionPromises);
        console.log(`Deleted ${postsCount} posts associated with event ${eventId}`);
      }
      
      // Now delete the event document
      await deleteDoc(doc(db, 'events', eventId));
      
      // Update the user's events array to remove this event
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.events && Array.isArray(userData.events)) {
          // Remove the event ID from the user's events array
          const updatedEvents = userData.events.filter((eventId: string) => eventId !== id);
          await updateDoc(userRef, { events: updatedEvents });
        }
      }
      
      // Navigate back to events page
      router.push('/events');
      
    } catch (err: any) {
      console.error('Error deleting event:', err);
      setError(`Failed to delete event: ${err.message}`);
      setIsDeleting(false);
    }
  };

  return {
    isSaving,
    isDeleting,
    fileInputRef,
    logoFile,
    handleInputChange,
    handleLogoChange,
    backgroundInputRef,
    handleBackgroundChange,
    clearSelectedFiles,
    handleSubmit,
    handleDelete
  };
}; 