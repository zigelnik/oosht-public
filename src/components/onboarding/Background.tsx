import React, { useState, useRef } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '@/hooks/useAuth';
import styles from './onboarding.module.css';

interface BackgroundProps {
  onUpload: (backgroundUrl: string) => void;
  onSkip: () => void;
  isCreating?: boolean;
}

const Background: React.FC<BackgroundProps> = ({ onUpload, onSkip, isCreating = false }) => {
  const { user } = useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    setIsUploading(true);
    
    try {
      const storage = getStorage();
      const fileExtension = file.name.split('.').pop();
      const storageRef = ref(storage, `eventBackgrounds/${user.uid}/${Date.now()}.${fileExtension}`);
      
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);
      
      onUpload(downloadUrl);
    } catch (error) {
      console.error('Error uploading image:', error);
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  return (
    <div className={styles.backgroundContainer}>
      <h1 className={styles.backgroundTitle}>בחירת רקע</h1>
      <p className={styles.backgroundSubtitle}>להעלות מהטלפון אישי</p>
      
      <input 
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept="image/*"
        onChange={handleFileUpload}
      />
      
      <button 
        className={styles.backgroundButton} 
        onClick={handleUploadClick}
        disabled={isUploading || isCreating}
      >
        {isCreating ? 'יוצר אירוע...' : isUploading ? 'מעלה...' : 'ממשיכים'}
      </button>
      
      <p 
        className={styles.skipText} 
        onClick={isCreating ? undefined : onSkip}
        style={{ 
          cursor: isCreating ? 'not-allowed' : 'pointer',
          opacity: isCreating ? 0.5 : 1 
        }}
      >
        דלג
      </p>
    </div>
  );
};

export default Background; 