import React, { useState, useRef } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '@/hooks/useAuth';
import styles from './onboarding.module.css';

interface BackgroundProps {
  onUpload: (backgroundUrl: string) => void;
  onSkip: () => void;
}

const Background: React.FC<BackgroundProps> = ({ onUpload, onSkip }) => {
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
    <div>
      <h1 className={styles.title}>Choose a Background</h1>
      
      <input 
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept="image/*"
        onChange={handleFileUpload}
      />
      
      <button 
        className={styles.button} 
        onClick={handleUploadClick}
        disabled={isUploading}
      >
        {isUploading ? 'Uploading...' : 'Upload From your Device'}
      </button>
      
      <div>
        <a 
          className={styles.optionLink}
          onClick={onSkip}
        >
          Choose Later
        </a>
      </div>
    </div>
  );
};

export default Background; 