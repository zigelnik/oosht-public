import React from 'react';
import { AlbumSettings } from '../AlbumCreationWizard';

interface StyleSelectionProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
}

// Define album style templates
const albumStyles = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Clean lines and minimalist design',
    background: '#ffffff',
    fontFamily: 'Arial, sans-serif',
    preview: '📘'
  },
  {
    id: 'vintage',
    name: 'Vintage',
    description: 'Classic retro feel with muted colors',
    background: '#f8f4e3',
    fontFamily: 'Georgia, serif',
    preview: '📔'
  },
  {
    id: 'elegant',
    name: 'Elegant',
    description: 'Sophisticated design with refined elements',
    background: '#f0f0f0',
    fontFamily: 'Garamond, serif',
    preview: '📕'
  },
  {
    id: 'colorful',
    name: 'Colorful',
    description: 'Vibrant and playful design with bold colors',
    background: '#e3f2fd',
    fontFamily: 'Verdana, sans-serif',
    preview: '📙'
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Simple, clean design with lots of white space',
    background: '#ffffff',
    fontFamily: 'Helvetica, sans-serif',
    preview: '📓'
  },
  {
    id: 'rustic',
    name: 'Rustic',
    description: 'Natural, earthy tones with textured elements',
    background: '#e6d7c3',
    fontFamily: 'Courier New, monospace',
    preview: '📗'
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
  { value: 'Courier New, monospace', label: 'Courier New' }
];

const StyleSelection: React.FC<StyleSelectionProps> = ({ albumSettings, updateSettings }) => {
  // Handle style selection
  const handleStyleSelection = (styleId: string) => {
    const selectedStyle = albumStyles.find(style => style.id === styleId);
    
    if (selectedStyle) {
      updateSettings({
        style: styleId,
        backgroundColor: selectedStyle.background,
        fontFamily: selectedStyle.fontFamily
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

  // Handle background color change
  const handleBackgroundColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateSettings({ backgroundColor: e.target.value });
  };

  // Handle font change
  const handleFontChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateSettings({ fontFamily: e.target.value });
  };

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
      gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
      gap: '20px',
      marginBottom: '30px'
    },
    styleCard: {
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      padding: '15px',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      height: '180px',
      display: 'flex',
      flexDirection: 'column' as const,
      justifyContent: 'space-between'
    },
    selectedStyleCard: {
      borderColor: '#4caf50',
      boxShadow: '0 0 0 2px rgba(76, 175, 80, 0.5)'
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
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>Choose Album Style</h3>
        <p>Select a style template for your album and customize its appearance.</p>
      </div>

      {/* Style templates */}
      <div style={styles.grid}>
        {albumStyles.map((style) => (
          <div
            key={style.id}
            style={{
              ...styles.styleCard,
              ...(albumSettings.style === style.id ? styles.selectedStyleCard : {}),
              backgroundColor: style.background
            }}
            onClick={() => handleStyleSelection(style.id)}
          >
            <div style={styles.stylePreview}>{style.preview}</div>
            <div>
              <div style={styles.styleName}>{style.name}</div>
              <div style={styles.styleDescription}>{style.description}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Layout options */}
      <div style={styles.layoutTitle}>Choose Photo Layout</div>
      <p>Select how your photos will be arranged in the album.</p>

      <div style={styles.grid}>
        {layoutOptions.map((layout) => (
          <div
            key={layout.id}
            style={{
              ...styles.layoutCard,
              ...(albumSettings.layout === layout.id ? styles.selectedLayoutCard : {})
            }}
            onClick={() => handleLayoutSelection(layout.id)}
          >
            <div style={{ height: '80px', margin: '0 auto' }}>
              {layout.icon}
            </div>
            <div>
              <div style={styles.styleName}>{layout.name}</div>
              <div style={styles.styleDescription}>{layout.description}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Advanced customization */}
      <div style={styles.advancedSection}>
        <h4>Advanced Customization</h4>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="coverTitle">Cover Title</label>
          <input
            id="coverTitle"
            type="text"
            style={styles.input}
            value={albumSettings.coverTitle}
            onChange={handleCoverTitleChange}
            placeholder="Enter album title for the cover"
          />
        </div>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="fontFamily">Font</label>
          <select
            id="fontFamily"
            style={styles.select}
            value={albumSettings.fontFamily}
            onChange={handleFontChange}
          >
            {fontOptions.map((font) => (
              <option key={font.value} value={font.value}>{font.label}</option>
            ))}
          </select>
        </div>
        
        <div style={styles.formGroup}>
          <label style={styles.label} htmlFor="backgroundColor">
            Background Color
            <input
              id="backgroundColor"
              type="color"
              value={albumSettings.backgroundColor}
              onChange={handleBackgroundColorChange}
              style={styles.colorInput}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default StyleSelection; 