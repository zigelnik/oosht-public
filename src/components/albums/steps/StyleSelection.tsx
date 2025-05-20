import React, { useState } from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';
import Image from 'next/image';

interface StyleSelectionProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
  goToStep?: (stepIndex: number) => void;
}

// Define album cover style templates
const albumStyles = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Clean, minimalist hard cover with sleek finish',
    background: '#ffffff',
    fontFamily: 'Arial, sans-serif',
    coverTexture: 'linear-gradient(45deg, #f5f5f5, #ffffff)',
    coverBorder: '1px solid #e0e0e0',
    coverShadow: '0 4px 8px rgba(0,0,0,0.1)',
    preview: '📘'
  },
  {
    id: 'vintage',
    name: 'Vintage Leather',
    description: 'Classic leather-bound look with aged patina',
    background: '#f8f4e3',
    fontFamily: 'Georgia, serif', 
    coverTexture: 'url(https://www.transparenttextures.com/patterns/leather.png), linear-gradient(45deg, #8B4513, #A0522D)',
    coverBorder: '1px solid #8B4513',
    coverShadow: '0 6px 10px rgba(0,0,0,0.3)',
    preview: '📔'
  },
  {
    id: 'elegant',
    name: 'Elegant Linen',
    description: 'Sophisticated linen-textured cover with gold accents',
    background: '#f0f0f0',
    fontFamily: 'Garamond, serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/linen.png), linear-gradient(45deg, #f5f5f0, #e8e8e0)',
    coverBorder: '1px solid #ddd',
    coverShadow: '0 4px 8px rgba(0,0,0,0.1)',
    preview: '📕'
  },
  {
    id: 'wedding',
    name: 'Wedding Album',
    description: 'Luxurious cream cover with subtle floral pattern',
    background: '#fffaf0',
    fontFamily: 'Baskerville, serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/clean-gray-paper.png), linear-gradient(45deg, #fffaf0, #fff5e6)',
    coverBorder: '1px solid #ffe0b3',
    coverShadow: '0 8px 16px rgba(0,0,0,0.1)',
    preview: '🤍'
  },
  {
    id: 'colorful',
    name: 'Colorful Canvas',
    description: 'Vibrant canvas cover with playful colors',
    background: '#e3f2fd',
    fontFamily: 'Verdana, sans-serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/fabric.png), linear-gradient(135deg, #e3f2fd, #bbdefb, #90caf9)',
    coverBorder: '1px solid #64b5f6',
    coverShadow: '0 6px 12px rgba(25,118,210,0.2)',
    preview: '📙'
  },
  {
    id: 'minimalist',
    name: 'Minimalist White',
    description: 'Clean white hard cover with subtle texture',
    background: '#ffffff',
    fontFamily: 'Helvetica, sans-serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/white-paper.png), linear-gradient(45deg, #ffffff, #fafafa)',
    coverBorder: '1px solid #f0f0f0',
    coverShadow: '0 4px 6px rgba(0,0,0,0.05)',
    preview: '📓'
  },
  {
    id: 'rustic',
    name: 'Rustic Wood',
    description: 'Natural wood-grain textured cover',
    background: '#e6d7c3',
    fontFamily: 'Courier New, monospace',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/wood.png), linear-gradient(45deg, #e6d7c3, #d4b995)',
    coverBorder: '1px solid #c9aa88',
    coverShadow: '0 6px 10px rgba(0,0,0,0.2)',
    preview: '📗'
  },
  {
    id: 'velvet',
    name: 'Velvet Touch',
    description: 'Soft velvet-textured cover with rich color',
    background: '#6a0dad',
    fontFamily: 'Times New Roman, serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/low-contrast-linen.png), linear-gradient(45deg, #6a0dad, #8a2be2)',
    coverBorder: '1px solid #5a039d',
    coverShadow: '0 8px 16px rgba(106,13,173,0.3)',
    preview: '💜'
  },
  {
    id: 'metallic',
    name: 'Metallic Foil',
    description: 'Shimmering metallic finish with modern appeal',
    background: '#e0e0e0',
    fontFamily: 'Roboto, sans-serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/brushed-alum.png), linear-gradient(45deg, #e0e0e0, #bbbbbb, #e0e0e0)',
    coverBorder: '1px solid #bbbbbb',
    coverShadow: '0 6px 12px rgba(0,0,0,0.15)',
    preview: '✨'
  },
  {
    id: 'fabric',
    name: 'Fabric Bound',
    description: 'Textured fabric cover with stitched binding',
    background: '#b3e5fc',
    fontFamily: 'Calibri, sans-serif',
    coverTexture: 'url(https://www.transparenttextures.com/patterns/binding-light.png), linear-gradient(45deg, #b3e5fc, #81d4fa)',
    coverBorder: '1px solid #4fc3f7',
    coverShadow: '0 4px 8px rgba(3,155,229,0.2)',
    preview: '📘'
  }
];

// Define album layout options
const layoutOptions = [
  {
    id: 'singleFullPage',
    name: 'Single Full Page',
    description: 'Each photo takes up a full page',
    preview: '🖼️',
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#ddd', margin: '0 auto' }}>
        <div style={{ width: '90%', height: '70px', background: '#999', margin: '5px auto' }}></div>
      </div>
    )
  },
  {
    id: 'twoPerPage',
    name: 'Two Per Page',
    description: 'Two photos side by side on each page',
    preview: '🖼️🖼️',
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#ddd', margin: '0 auto', display: 'flex' }}>
        <div style={{ width: '45%', height: '70px', background: '#999', margin: '5px auto' }}></div>
        <div style={{ width: '45%', height: '70px', background: '#999', margin: '5px auto' }}></div>
      </div>
    )
  },
  {
    id: 'threePerPage',
    name: 'Three Per Page',
    description: 'One large photo with two smaller ones',
    preview: '🖼️🖼️🖼️',
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#ddd', margin: '0 auto', display: 'flex' }}>
        <div style={{ width: '60%', height: '70px', background: '#999', margin: '5px 2px' }}></div>
        <div style={{ width: '38%', height: '70px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: '33px', background: '#999', margin: '5px 2px' }}></div>
          <div style={{ height: '33px', background: '#999', margin: '5px 2px' }}></div>
        </div>
      </div>
    )
  },
  {
    id: 'collage',
    name: 'Collage',
    description: 'Multiple photos arranged in a collage style',
    preview: '🖼️🖼️🖼️🖼️',
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#ddd', margin: '0 auto', position: 'relative' }}>
        <div style={{ width: '40%', height: '35px', background: '#999', position: 'absolute', top: '5px', left: '5px' }}></div>
        <div style={{ width: '50%', height: '40px', background: '#999', position: 'absolute', top: '5px', right: '5px' }}></div>
        <div style={{ width: '30%', height: '30px', background: '#999', position: 'absolute', bottom: '5px', left: '5px' }}></div>
        <div style={{ width: '60%', height: '25px', background: '#999', position: 'absolute', bottom: '5px', right: '5px' }}></div>
      </div>
    )
  }
];

// Font options
const fontOptions = [
  { value: 'Arial, sans-serif', label: 'Arial' },
  { value: 'Helvetica, sans-serif', label: 'Helvetica' },
  { value: 'Times New Roman, serif', label: 'Times New Roman' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: 'Verdana, sans-serif', label: 'Verdana' },
  { value: 'Courier New, monospace', label: 'Courier New' },
  { value: 'Garamond, serif', label: 'Garamond' },
  { value: 'Baskerville, serif', label: 'Baskerville' },
  { value: 'Palatino, serif', label: 'Palatino' },
  { value: 'Calibri, sans-serif', label: 'Calibri' }
];

const StyleSelection: React.FC<StyleSelectionProps> = ({ albumSettings, updateSettings, events }) => {
  const [showCoverImageUploader, setShowCoverImageUploader] = useState(false);
  const [coverPhotoPreview, setCoverPhotoPreview] = useState<string | null>(albumSettings.coverImageUrl || null);
  
  // Handle style selection
  const handleStyleSelection = (styleId: string) => {
    const selectedStyle = albumStyles.find(style => style.id === styleId);
    
    if (selectedStyle) {
      updateSettings({
        style: styleId,
        backgroundColor: selectedStyle.background,
        fontFamily: selectedStyle.fontFamily,
        coverTexture: selectedStyle.coverTexture,
        coverBorder: selectedStyle.coverBorder,
        coverShadow: selectedStyle.coverShadow
      });
    }
  };

  // Handle layout selection
  const handleLayoutSelection = (layoutId: string) => {
    updateSettings({
      layout: layoutId
    });
  };

  // Handle cover title change
  const handleCoverTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ coverTitle: e.target.value });
  };
  
  // Handle cover subtitle change
  const handleCoverSubtitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ coverSubtitle: e.target.value });
  };

  // Handle text color change
  const handleTextColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ textColor: e.target.value });
  };

  // Handle background color change
  const handleBackgroundColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ backgroundColor: e.target.value });
  };

  // Handle font change
  const handleFontChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateSettings({ fontFamily: e.target.value });
  };
  
  // Handle show page numbers toggle
  const handleShowPageNumbersChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ showPageNumbers: e.target.checked });
  };

  // Handle cover image file upload
  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const imageUrl = reader.result as string;
      setCoverPhotoPreview(imageUrl);
      updateSettings({ coverImageUrl: imageUrl });
    };
    reader.readAsDataURL(file);
  };

  // Toggle the cover image uploader
  const toggleCoverImageUploader = () => {
    setShowCoverImageUploader(!showCoverImageUploader);
    if (!showCoverImageUploader && coverPhotoPreview) {
      // If toggling off and we had a preview, clear it and the setting
      setCoverPhotoPreview(null);
      updateSettings({ coverImageUrl: null });
    }
  };
  
  // Get the event name for the cover title placeholder
  const eventName = events.find(e => e.id === albumSettings.eventId)?.name || 'Event Album';

  // Get the selected style
  const selectedStyle = albumStyles.find(style => style.id === albumSettings.style) || albumStyles[0];

  // Styles
  const styles = {
    container: {
      marginBottom: '30px'
    },
    header: {
      marginBottom: '20px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
      gap: '20px',
      marginBottom: '30px'
    },
    styleCard: {
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '15px',
      cursor: 'pointer',
      transition: 'all 0.3s ease',
      height: '200px',
      display: 'flex',
      flexDirection: 'column' as const,
      justifyContent: 'space-between',
      position: 'relative' as const,
      overflow: 'hidden'
    },
    selectedStyleCard: {
      borderColor: '#4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5)'
    },
    coverPreview: {
      width: '100%',
      height: '120px',
      borderRadius: '5px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#333',
      fontSize: '20px',
      fontWeight: 'bold' as const,
      position: 'relative' as const,
      boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
      marginBottom: '10px',
      perspective: '1000px',
      transformStyle: 'preserve-3d' as const
    },
    coverContent: {
      textAlign: 'center' as const,
      width: '100%',
      padding: '10px'
    },
    layoutCard: {
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '15px',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      height: '150px',
      display: 'flex',
      flexDirection: 'column' as const,
      justifyContent: 'space-between'
    },
    selectedLayoutCard: {
      borderColor: '#4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5)'
    },
    stylePreview: {
      fontSize: '48px',
      textAlign: 'center' as const,
      marginBottom: '10px'
    },
    styleName: {
      fontSize: '16px',
      fontWeight: 'bold' as const,
      marginBottom: '5px'
    },
    styleDescription: {
      fontSize: '14px',
      color: '#666'
    },
    layoutTitle: {
      fontSize: '18px',
      fontWeight: 'bold' as const,
      marginTop: '30px',
      marginBottom: '15px',
      borderBottom: '1px solid #eee',
      paddingBottom: '10px'
    },
    advancedSection: {
      marginTop: '30px',
      padding: '20px',
      backgroundColor: '#f9f9f9',
      borderRadius: '8px'
    },
    formGroup: {
      marginBottom: '20px'
    },
    label: {
      display: 'block',
      marginBottom: '8px',
      fontWeight: 'bold' as const
    },
    input: {
      width: '100%',
      padding: '8px 12px',
      borderRadius: '4px',
      border: '1px solid #ddd',
      fontSize: '14px'
    },
    select: {
      width: '100%',
      padding: '8px 12px',
      borderRadius: '4px',
      border: '1px solid #ddd',
      fontSize: '14px',
      backgroundColor: '#fff'
    },
    colorInput: {
      padding: '0',
      width: '50px',
      height: '30px',
      cursor: 'pointer'
    },
    previewSection: {
      marginTop: '30px',
      padding: '20px',
      backgroundColor: '#f0f0f0',
      borderRadius: '8px',
      boxShadow: 'inset 0 0 5px rgba(0,0,0,0.1)'
    },
    albumPreview: {
      width: '300px',
      height: '200px',
      margin: '0 auto',
      perspective: '1000px',
      position: 'relative' as const
    },
    coverPreviewTitle: {
      fontSize: '22px',
      marginBottom: '10px',
      fontWeight: 'bold' as const,
      textAlign: 'center' as const
    },
    tabContainer: {
      display: 'flex',
      marginBottom: '20px',
      borderBottom: '1px solid #ddd'
    },
    tab: {
      padding: '10px 20px',
      cursor: 'pointer',
      backgroundColor: '#f5f5f5',
      borderTopLeftRadius: '8px',
      borderTopRightRadius: '8px',
      marginRight: '5px',
      border: '1px solid #ddd',
      borderBottom: 'none'
    },
    activeTab: {
      backgroundColor: '#fff',
      borderBottom: '1px solid white',
      marginBottom: '-1px',
      fontWeight: 'bold'
    },
    fileInput: {
      width: '100%',
      padding: '10px',
      border: '1px dashed #ccc',
      borderRadius: '4px',
      marginTop: '10px',
      cursor: 'pointer'
    },
    imagePreviewContainer: {
      width: '100%',
      height: '200px',
      marginTop: '15px',
      position: 'relative' as const,
      border: '1px solid #ddd',
      borderRadius: '4px',
      overflow: 'hidden'
    },
    switchContainer: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '15px'
    },
    switch: {
      position: 'relative' as const,
      display: 'inline-block',
      width: '40px',
      height: '20px',
      marginRight: '10px'
    },
    switchInput: {
      opacity: 0,
      width: 0,
      height: 0
    },
    switchSlider: {
      position: 'absolute' as const,
      cursor: 'pointer',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: '#ccc',
      transition: '0.4s',
      borderRadius: '34px'
    },
    switchSliderChecked: {
      backgroundColor: '#2196F3'
    },
    switchSliderBefore: {
      position: 'absolute' as const,
      content: '""',
      height: '16px',
      width: '16px',
      left: '2px',
      bottom: '2px',
      backgroundColor: 'white',
      transition: '0.4s',
      borderRadius: '50%'
    },
    switchSliderCheckedBefore: {
      transform: 'translateX(20px)'
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Album Style Setup</h3>
        <p>Customize the appearance of your album cover and pages</p>
      </div>

      <div style={styles.tabContainer}>
        <div 
          style={{ 
            ...styles.tab, 
            ...(showCoverImageUploader ? {} : styles.activeTab) 
          }}
          onClick={() => setShowCoverImageUploader(false)}
        >
          Cover Style
        </div>
        <div 
          style={{ 
            ...styles.tab, 
            ...(showCoverImageUploader ? styles.activeTab : {}) 
          }}
          onClick={() => setShowCoverImageUploader(true)}
        >
          Custom Cover Image
        </div>
      </div>

      {showCoverImageUploader ? (
        <div>
          <p>Upload a custom image for your album cover</p>
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleCoverImageChange}
            style={styles.fileInput}
          />
          
          {coverPhotoPreview && (
            <div>
              <div style={styles.imagePreviewContainer}>
                <img 
                  src={coverPhotoPreview} 
                  alt="Cover preview" 
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setCoverPhotoPreview(null);
                  updateSettings({ coverImageUrl: null });
                }}
                style={{
                  backgroundColor: '#f44336',
                  color: 'white',
                  border: 'none',
                  padding: '8px 12px',
                  marginTop: '10px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px'
                }}
              >
                <span style={{ marginRight: '5px' }}>✕</span> Remove Custom Cover Image
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Style templates */}
          <div style={styles.grid}>
            {albumStyles.map((style) => (
              <div
                key={style.id}
                style={{
                  ...styles.styleCard,
                  ...(albumSettings.style === style.id ? styles.selectedStyleCard : {})
                }}
                onClick={() => handleStyleSelection(style.id)}
              >
                <div 
                  style={{
                    ...styles.coverPreview,
                    background: style.coverTexture,
                    border: style.coverBorder,
                    boxShadow: style.coverShadow
                  }}
                >
                  <div style={styles.coverContent}>
                    Album
                  </div>
                </div>
                <div>
                  <div style={styles.styleName}>{style.name}</div>
                  <div style={styles.styleDescription}>{style.description}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Cover customization */}
      <div style={styles.advancedSection}>
        <h4>Cover Settings</h4>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="coverTitle">Cover Title</label>
          <input
            id="coverTitle"
            type="text"
            style={styles.input}
            value={albumSettings.coverTitle || ''}
            onChange={handleCoverTitleChange}
            placeholder={`Enter album title (default: ${eventName})`}
          />
        </div>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="coverSubtitle">Cover Subtitle</label>
          <input
            id="coverSubtitle"
            type="text"
            style={styles.input}
            value={albumSettings.coverSubtitle || ''}
            onChange={handleCoverSubtitleChange}
            placeholder="Memories from (optional)"
          />
        </div>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="fontFamily">Cover Font</label>
          <select
            id="fontFamily"
            style={styles.select}
            value={albumSettings.fontFamily || ''}
            onChange={handleFontChange}
          >
            {fontOptions.map((font) => (
              <option key={font.value} value={font.value}>{font.label}</option>
            ))}
          </select>
        </div>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="textColor">
            Text Color
            <input
              id="textColor"
              type="color"
              value={albumSettings.textColor || '#000000'}
              onChange={handleTextColorChange}
              style={styles.colorInput}
            />
          </label>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
            This sets the color of text on your album pages and cover.
          </div>
        </div>
      </div>
      
      {/* Design Settings */}
      <div style={styles.advancedSection}>
        <h4>Design Settings</h4>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="backgroundColor">
            Page Background Color
            <input
              id="backgroundColor"
              type="color"
              value={albumSettings.backgroundColor || '#ffffff'}
              onChange={handleBackgroundColorChange}
              style={styles.colorInput}
            />
          </label>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
            This sets the background color of the inner pages of your album.
          </div>
        </div>

        <div style={styles.switchContainer}>
          <label style={styles.switch}>
            <input
              type="checkbox"
              checked={albumSettings.showPageNumbers ?? true}
              onChange={handleShowPageNumbersChange}
              style={styles.switchInput}
            />
            <span style={{
              ...styles.switchSlider,
              ...(albumSettings.showPageNumbers ? styles.switchSliderChecked : {})
            }}>
              <span style={{
                ...styles.switchSliderBefore,
                ...(albumSettings.showPageNumbers ? styles.switchSliderCheckedBefore : {})
              }}></span>
            </span>
          </label>
          <div>Show page numbers</div>
        </div>
      </div>
      
      {/* Cover preview */}
      <div style={styles.previewSection}>
        <div style={styles.coverPreviewTitle}>Cover Preview</div>
        <div style={styles.albumPreview}>
          <div 
            key={`${albumSettings.coverTitle}-${albumSettings.coverSubtitle}-${albumSettings.textColor}-${coverPhotoPreview ? 'image' : 'style'}`}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '8px',
              background: coverPhotoPreview ? `url(${coverPhotoPreview}) center/cover no-repeat` : selectedStyle.coverTexture,
              border: selectedStyle.coverBorder,
              boxShadow: selectedStyle.coverShadow,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: albumSettings.fontFamily
            }}
          >
            <div style={{ 
              padding: '10px', 
              textAlign: 'center' as const,
              color: albumSettings.textColor || '#000',
              backgroundColor: coverPhotoPreview ? 'rgba(255, 255, 255, 0.7)' : 'transparent',
              backdropFilter: coverPhotoPreview ? 'blur(5px)' : 'none',
              borderRadius: '5px',
            }}>
              <h2 style={{ margin: '0 0 10px 0', fontSize: '24px' }}>
                {albumSettings.coverTitle || 'My Album'}
              </h2>
              <div style={{ fontSize: '16px' }}>
                {albumSettings.coverSubtitle || new Date().getFullYear()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StyleSelection; 