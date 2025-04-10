import { useState, useEffect } from 'react';
import Head from 'next/head';
import { initNsfwModel, waitForModelReady, checkImageForNSFW } from '@/utils/nsfwCheck';

export default function TestNSFWPage() {
  const [status, setStatus] = useState('Not loaded');
  const [predictions, setPredictions] = useState<any[]>([]);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function loadModel() {
      setStatus('Loading model...');
      try {
        const modelLoaded = await initNsfwModel();
        if (modelLoaded) {
          setStatus('Model loaded successfully');
        } else {
          setStatus('Failed to load model');
        }
      } catch (err) {
        setStatus(`Error loading model: ${err}`);
      }
    }

    loadModel();
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCheck = async () => {
    if (!imagePreview) return;
    
    setIsLoading(true);
    setPredictions([]);
    
    try {
      // Make sure model is ready
      const isModelReady = await waitForModelReady(5000);
      if (!isModelReady) {
        setStatus('Model not ready, cannot check image');
        setIsLoading(false);
        return;
      }
      
      // Check the image
      const result = await checkImageForNSFW(imagePreview);
      
      // Update UI
      setStatus(`NSFW Check Result: ${result.isNSFW ? 'Inappropriate content detected' : 'Content appears appropriate'}`);
      setPredictions(result.predictions || []);
    } catch (err) {
      setStatus(`Error checking image: ${err}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
      <Head>
        <title>NSFW Detection Test</title>
      </Head>
      
      <h1>NSFW Detection Test Page</h1>
      <p>Status: {status}</p>
      
      <div style={{ marginTop: '20px' }}>
        <input 
          type="file" 
          accept="image/*" 
          onChange={handleImageSelect} 
          style={{ marginBottom: '10px' }} 
        />
        
        {imagePreview && (
          <div style={{ marginTop: '10px' }}>
            <img 
              src={imagePreview} 
              alt="Preview" 
              style={{ maxWidth: '100%', maxHeight: '300px' }} 
            />
            
            <button 
              onClick={handleCheck} 
              disabled={isLoading}
              style={{ 
                display: 'block', 
                marginTop: '10px',
                padding: '8px 16px',
                backgroundColor: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: isLoading ? 'not-allowed' : 'pointer'
              }}
            >
              {isLoading ? 'Checking...' : 'Check Image'}
            </button>
          </div>
        )}
        
        {predictions.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <h3>Classifications:</h3>
            <ul>
              {predictions.map((pred, index) => (
                <li key={index}>
                  {pred.className}: {(pred.probability * 100).toFixed(2)}%
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
} 