import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AlbumSettings, AlbumPage } from '../AlbumCreationWizard';
import { v4 as uuidv4 } from 'uuid';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

// Define item types for drag and drop
const ItemTypes = {
  PHOTO: 'photo',
  ELEMENT: 'element'
};

// Define types for layout slots
interface SlotPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
}

// Define the interface for element properties
interface PageElement {
  id: string;
  type: 'image';
  position: {
    x: number;
    y: number;
  };
  size: {
    width: number;
    height: number;
  };
  rotation: number;
  zIndex: number;
  imageUrl: string;
  imageId?: string; // ID reference to the photo from albumSettings.photos
}

// Define interface for page data
interface CustomPage {
  id: string;
  pageNumber: number;
  layoutTemplateId: string;
  elements: PageElement[];
  backgroundColor?: string;
  layout: string; // Required by AlbumPage
  photoIds: string[];
  photoPositions: { [key: string]: string };
  photoSizePositions?: { [key: string]: any };
}

// Define interface for component props
interface PageCustomizationProps {
  events: any[];
  albumSettings: AlbumSettings;
  updateSettings: (settings: Partial<AlbumSettings>) => void;
  goToStep?: (stepIndex: number) => void;
}

// Define layout templates
const layoutTemplates: {
  id: string;
  name: string;
  description: string;
  slots: number;
  slotPositions: SlotPosition[];
  icon: React.ReactNode;
}[] = [
  {
    id: 'singlePhoto',
    name: 'Single Photo',
    description: 'One photo takes up the entire page',
    slots: 1,
    slotPositions: [
      { x: 50, y: 50, width: 80, height: 80 }
    ],
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#f5f5f5', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: '85%', height: '85%', background: '#ddd', border: '1px dashed #999' }}></div>
      </div>
    )
  },
  {
    id: 'twoPhotoVertical',
    name: 'Two Photos Vertical',
    description: 'Two photos stacked vertically',
    slots: 2,
    slotPositions: [
      { x: 50, y: 30, width: 80, height: 40 },
      { x: 50, y: 75, width: 80, height: 40 }
    ],
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#f5f5f5', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '5px 0' }}>
        <div style={{ width: '100%', height: '45%', background: '#ddd', border: '1px dashed #999' }}></div>
        <div style={{ width: '100%', height: '45%', background: '#ddd', border: '1px dashed #999' }}></div>
      </div>
    )
  },
  {
    id: 'threePhotos',
    name: 'Three Photos',
    description: 'Two photos on left, one on right',
    slots: 3,
    slotPositions: [
      { x: 25, y: 30, width: 45, height: 40 }, // Top left
      { x: 25, y: 75, width: 45, height: 40 }, // Bottom left
      { x: 75, y: 50, width: 45, height: 85 }  // Right side
    ],
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#f5f5f5', display: 'flex', padding: '5px' }}>
        <div style={{ width: '50%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', paddingRight: '2px' }}>
          <div style={{ width: '100%', height: '48%', background: '#ddd', border: '1px dashed #999' }}></div>
          <div style={{ width: '100%', height: '48%', background: '#ddd', border: '1px dashed #999' }}></div>
        </div>
        <div style={{ width: '50%', height: '100%', paddingLeft: '2px' }}>
          <div style={{ width: '100%', height: '100%', background: '#ddd', border: '1px dashed #999' }}></div>
        </div>
      </div>
    )
  },
  {
    id: 'collage',
    name: 'Collage',
    description: 'Multiple photos arranged as a collage',
    slots: 4,
    slotPositions: [
      { x: 30, y: 30, width: 35, height: 35, rotation: -5 },
      { x: 70, y: 35, width: 40, height: 30, rotation: 3 },
      { x: 35, y: 70, width: 30, height: 35, rotation: 2 },
      { x: 65, y: 65, width: 30, height: 40, rotation: -3 }
    ],
    icon: (
      <div style={{ width: '100%', height: '80px', background: '#f5f5f5', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '10px', left: '10px', width: '40%', height: '40%', background: '#ddd', border: '1px dashed #999', transform: 'rotate(-5deg)' }}></div>
        <div style={{ position: 'absolute', top: '10px', right: '10px', width: '40%', height: '35%', background: '#ddd', border: '1px dashed #999', transform: 'rotate(3deg)' }}></div>
        <div style={{ position: 'absolute', bottom: '10px', left: '15px', width: '35%', height: '35%', background: '#ddd', border: '1px dashed #999', transform: 'rotate(2deg)' }}></div>
        <div style={{ position: 'absolute', bottom: '10px', right: '15px', width: '40%', height: '40%', background: '#ddd', border: '1px dashed #999', transform: 'rotate(-3deg)' }}></div>
      </div>
    )
  }
];

// Draggable Photo component for the sidebar
const DraggablePhoto = ({ photo, onDragStart, isUsed }: { 
  photo: { id: string; imageData: string }; 
  onDragStart: (photoId: string) => void;
  isUsed?: boolean;
}) => {
  const [{ isDragging }, dragRef] = useDrag(() => ({
    type: ItemTypes.PHOTO,
    item: { id: photo.id, imageUrl: photo.imageData },
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
    end: (item, monitor) => {
      if (monitor.didDrop()) {
        onDragStart(photo.id);
      }
    }
  }), [photo.id, photo.imageData, onDragStart]);

  return (
    <div
      ref={dragRef as any} // Type assertion to avoid TypeScript errors
      style={{
        width: '100%',
        marginBottom: '10px',
        cursor: 'grab',
        opacity: isDragging ? 0.5 : 1,
        position: 'relative'
      }}
    >
      <img
        src={photo.imageData}
        alt="Album photo"
        style={{
          width: '100%',
          height: '100px',
          objectFit: 'cover',
          borderRadius: '4px',
          border: isUsed ? '2px solid #4caf50' : '1px solid #ddd',
          filter: isUsed ? 'none' : 'none'
        }}
      />
      {isUsed && (
        <div style={{
          position: 'absolute',
          top: '5px',
          right: '5px',
          backgroundColor: '#4caf50',
          color: 'white',
          borderRadius: '50%',
          width: '24px',
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '14px',
          fontWeight: 'bold'
        }}>
          ✓
        </div>
      )}
    </div>
  );
};

// Resizable element component for the canvas
const ResizableElement = ({ 
  element, 
  isSelected, 
  onSelect, 
  onUpdate, 
  onDelete 
}: {
  element: PageElement;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updatedElement: PageElement) => void;
  onDelete: () => void;
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startSize, setStartSize] = useState({ width: 0, height: 0 });
  const elementRef = useRef<HTMLDivElement>(null);

  // Handle resize start on the resize handles
  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();

    setIsResizing(true);
    setResizeHandle(handle);
    setStartPos({ x: e.clientX, y: e.clientY });
    setStartSize({
      width: element.size.width,
      height: element.size.height
    });
    onSelect();

    // Add event listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle mouse move for resizing
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isResizing && resizeHandle) {
      // Calculate the change
      const dx = e.clientX - startPos.x;
      const dy = e.clientY - startPos.y;

      // Get canvas size for percentage calculations
      const canvasRect = elementRef.current?.parentElement?.getBoundingClientRect();
      if (!canvasRect) return;
      
      const dxPercent = (dx / canvasRect.width) * 100;
      const dyPercent = (dy / canvasRect.height) * 100;

      // Calculate new size based on handle
      let newWidth = startSize.width;
      let newHeight = startSize.height;

      // Handle specific resize directions
      if (resizeHandle.includes('e')) {
        newWidth = Math.max(10, startSize.width + dxPercent);
      }
      if (resizeHandle.includes('w')) {
        newWidth = Math.max(10, startSize.width - dxPercent);
      }
      if (resizeHandle.includes('s')) {
        newHeight = Math.max(10, startSize.height + dyPercent);
      }
      if (resizeHandle.includes('n')) {
        newHeight = Math.max(10, startSize.height - dyPercent);
      }

      // Constrain maximum size
      newWidth = Math.min(newWidth, 100);
      newHeight = Math.min(newHeight, 100);

      // Update element size
      onUpdate({
        ...element,
        size: { width: newWidth, height: newHeight }
      });
    }
  }, [isResizing, resizeHandle, startPos, startSize, element, onUpdate]);

  // Handle mouse up to stop resizing
  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
    setResizeHandle(null);

    // Remove event listeners
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  // Clean up event listeners on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  // Handle clicking to select
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect();
  };

  // Handle rotation
  const handleRotate = (amount: number) => {
    onUpdate({
      ...element,
      rotation: (element.rotation + amount) % 360
    });
  };

  // Delete element
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  // Render resize handles if selected
  const renderResizeHandles = () => {
    if (!isSelected) return null;

    const handles = [
      { position: 'nw', cursor: 'nwse-resize' },
      { position: 'n', cursor: 'ns-resize' },
      { position: 'ne', cursor: 'nesw-resize' },
      { position: 'e', cursor: 'ew-resize' },
      { position: 'se', cursor: 'nwse-resize' },
      { position: 's', cursor: 'ns-resize' },
      { position: 'sw', cursor: 'nesw-resize' },
      { position: 'w', cursor: 'ew-resize' }
    ];

    return handles.map(handle => (
      <div
        key={handle.position}
        className={`resize-handle ${handle.position}`}
        onMouseDown={(e) => handleResizeStart(e, handle.position)}
        style={{
          position: 'absolute',
          width: '8px',
          height: '8px',
          backgroundColor: 'white',
          border: '1px solid #4caf50',
          cursor: handle.cursor,
          ...(handle.position.includes('n') && { top: '-4px' }),
          ...(handle.position.includes('e') && { right: '-4px' }),
          ...(handle.position.includes('s') && { bottom: '-4px' }),
          ...(handle.position.includes('w') && { left: '-4px' }),
          ...(handle.position === 'n' && { left: 'calc(50% - 4px)' }),
          ...(handle.position === 's' && { left: 'calc(50% - 4px)' }),
          ...(handle.position === 'e' && { top: 'calc(50% - 4px)' }),
          ...(handle.position === 'w' && { top: 'calc(50% - 4px)' }),
          zIndex: 10
        }}
      />
    ));
  };

  // Render controls if selected
  const renderControls = () => {
    if (!isSelected) return null;

    return (
      <div style={{
        position: 'absolute',
        top: '-30px',
        right: '0',
        display: 'flex',
        gap: '5px'
      }}>
        <button
          onClick={(e) => { e.stopPropagation(); handleRotate(-15); }}
          style={{
            width: '24px',
            height: '24px',
            padding: '0',
            borderRadius: '50%',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px'
          }}
        >
          ↺
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleRotate(15); }}
          style={{
            width: '24px',
            height: '24px',
            padding: '0',
            borderRadius: '50%',
            border: '1px solid #ddd',
            backgroundColor: 'white',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px'
          }}
        >
          ↻
        </button>
        <button
          onClick={handleDelete}
          style={{
            width: '24px',
            height: '24px',
            padding: '0',
            borderRadius: '50%',
            border: '1px solid #f44336',
            backgroundColor: '#f44336',
            color: 'white',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px'
          }}
        >
          ×
        </button>
      </div>
    );
  };

  return (
    <div
      ref={elementRef}
      onClick={handleClick}
      style={{
        position: 'absolute',
        top: `${element.position.y}%`,
        left: `${element.position.x}%`,
        width: `${element.size.width}%`,
        height: `${element.size.height}%`,
        transform: `translate(-50%, -50%) rotate(${element.rotation}deg)`,
        cursor: isResizing ? 'grabbing' : 'default',
        zIndex: element.zIndex,
        border: isSelected ? '2px solid #4caf50' : 'none'
      }}
    >
      {element.type === 'image' && (
        <img
          src={element.imageUrl}
          alt="Element"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            userSelect: 'none'
          }}
          draggable={false}
        />
      )}
      {renderResizeHandles()}
      {renderControls()}
    </div>
  );
};

// Canvas component with drop functionality
const CanvasDropArea = ({ 
  children, 
  onDrop, 
  backgroundColor,
  onClick 
}: {
  children: React.ReactNode;
  onDrop: (item: any, position: { x: number, y: number }) => void;
  backgroundColor: string;
  onClick: () => void;
}) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const [, drop] = useDrop(() => ({
    accept: ItemTypes.PHOTO, // Only accept photos, not elements
    drop: (item: { id: string, imageUrl?: string }, monitor) => {
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      if (!canvasRect) return;
      
      const clientOffset = monitor.getClientOffset();
      if (!clientOffset) return;
      
      // Calculate percentage position within canvas
      const x = ((clientOffset.x - canvasRect.left) / canvasRect.width) * 100;
      const y = ((clientOffset.y - canvasRect.top) / canvasRect.height) * 100;
      
      // Handle new photo being dropped
      onDrop(item, { x, y });
    }
  }), [onDrop]);
  
  return (
    <div 
      ref={(node) => {
        drop(node as any);
        canvasRef.current = node;
      }}
      onClick={onClick}
      style={{
        flex: '1',
        aspectRatio: '1 / 1.414', // A4 aspect ratio
        backgroundColor: backgroundColor || '#ffffff',
        border: '1px solid #ddd',
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {children}
    </div>
  );
};

const PageCustomization: React.FC<PageCustomizationProps> = ({ albumSettings, updateSettings, goToStep }) => {
  // State for managing pages
  const [pages, setPages] = useState<CustomPage[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [usedPhotoIds, setUsedPhotoIds] = useState<Set<string>>(new Set());
  const [notification, setNotification] = useState<string | null>(null);
  const [allUsedPhotoIds, setAllUsedPhotoIds] = useState<Set<string>>(new Set());
  const [isInitializing, setIsInitializing] = useState(true);
  
  // Initialize pages from album settings or create default blank pages
  useEffect(() => {
    setIsInitializing(true);
    // console.log('Initializing pages from album settings:', {
      // hasCustomPages: albumSettings.customPages && albumSettings.customPages.length > 0,
      // customPagesCount: albumSettings.customPages?.length || 0
    // });

    if (albumSettings.customPages && albumSettings.customPages.length > 0) {
      // Convert existing custom pages to our format
      const convertedPages = albumSettings.customPages.map((page, index) => {
        const elements: PageElement[] = [];
        
        // Convert photoIds to elements
        if (page.photoIds) {
          page.photoIds.forEach(photoId => {
            const photo = albumSettings.photos.find(p => p.id === photoId);
            if (photo) {
              const sizePosition = page.photoSizePositions?.[photoId];
              elements.push({
                id: uuidv4(),
                type: 'image',
                imageId: photoId,
                imageUrl: photo.imageData,
                position: {
                  x: sizePosition?.x || 50,
                  y: sizePosition?.y || 50
                },
                size: {
                  width: sizePosition?.width || 80,
                  height: sizePosition?.height || 80
                },
                rotation: sizePosition?.rotation || 0,
                zIndex: sizePosition?.zIndex || 1
              });
            }
          });
        }
        
        return {
          id: page.id,
          pageNumber: index + 1,
          layoutTemplateId: page.layout || 'singlePhoto',
          layout: page.layout || 'singlePhoto', // Set layout same as layoutTemplateId
          elements,
          backgroundColor: page.backgroundColor || albumSettings.backgroundColor,
          photoIds: page.photoIds || [],
          photoPositions: page.photoPositions || {},
          photoSizePositions: page.photoSizePositions || {}
        };
      });
      
      // console.log('Setting pages from customPages:', convertedPages.length);
      setPages(convertedPages);
    } else {
      // Create a default blank page instead of creating one per photo
      const defaultPages: CustomPage[] = [
        {
          id: uuidv4(),
          pageNumber: 1,
          layoutTemplateId: 'singlePhoto',
          layout: 'singlePhoto',
          elements: [],
          backgroundColor: albumSettings.backgroundColor,
          photoIds: [],
          photoPositions: {},
          photoSizePositions: {}
        }
      ];
      
      // console.log('Setting default pages');
      setPages(defaultPages);
    }
    // Set initialization flag to false after a short delay to allow state to update
    setTimeout(() => {
      setIsInitializing(false);
      // console.log('Initialization complete');
    }, 100);
  }, [albumSettings.photos.length, albumSettings.customPages]); // Track both photos length and customPages changes
  
  // Save pages back to album settings when they change
  useEffect(() => {
    // Only save back to album settings if this change wasn't triggered by initialization
    if (pages.length > 0 && !isInitializing) {
      // console.log('Saving pages to album settings:', {
      //   pagesCount: pages.length,
      //   isInitializing
      // });
      
      // First, ensure all pages have correct mappings
      const updatedPages = pages.map(page => {
        // Fix any missing photoIds or photoPositions
        const photoIds = page.elements
          .filter(el => el.type === 'image' && el.imageId)
          .map(el => el.imageId as string);
          
        // Build photoPositions from elements
        const photoPositions: { [key: string]: string } = {};
        const photoSizePositions: { [key: string]: any } = {};
        
        page.elements.forEach((element, index) => {
          if (element.type === 'image' && element.imageId) {
            // Ensure consistent position naming: position-1, position-2, etc.
            photoPositions[element.imageId] = `position-${index + 1}`;
            
            // Save size and position data with default values for any undefined properties
            photoSizePositions[element.imageId] = {
              x: element.position.x || 50,
              y: element.position.y || 50,
              width: element.size.width || 80,
              height: element.size.height || 80,
              rotation: element.rotation || 0,
              zIndex: element.zIndex || 1
            };
          }
        });
        
        return {
          ...page,
          photoIds,
          photoPositions,
          photoSizePositions
        };
      });

      // Now convert to the format expected by AlbumCreationWizard
      const customPages: AlbumPage[] = updatedPages.map(page => {
        return {
          id: page.id,
          layout: page.layoutTemplateId,
          photoIds: page.photoIds,
          photoPositions: page.photoPositions,
          photoSizePositions: page.photoSizePositions,
          backgroundColor: page.backgroundColor
        };
      });
      
      updateSettings({ customPages });
    }
  }, [pages, isInitializing]);
  
  // Get current page data
  const currentPage = pages[currentPageIndex] || null;
  
  // Update used photo IDs when pages change
  useEffect(() => {
    // Update photos used on current page
    if (currentPage) {
      setUsedPhotoIds(new Set(currentPage.elements
        .filter(el => el.type === 'image' && el.imageId)
        .map(el => el.imageId as string)));
    } else {
      setUsedPhotoIds(new Set());
    }
    
    // Update all used photos across all pages
    const allUsed = new Set<string>();
    pages.forEach(page => {
      page.elements
        .filter(el => el.type === 'image' && el.imageId)
        .forEach(el => {
          if (el.imageId) allUsed.add(el.imageId);
        });
    });
    setAllUsedPhotoIds(allUsed);
  }, [pages, currentPage]);
  
  // Handle changing layout of the current page
  const handleLayoutChange = (layoutId: string) => {
    if (!currentPage) return;
    
    // Get layout configuration
    const layout = layoutTemplates.find(l => l.id === layoutId);
    if (!layout) return;
    
    // Confirm before clearing elements if any exist
    if (currentPage.elements.length > 0) {
      if (!window.confirm('Changing layout will clear all photos on this page. Continue?')) {
        return; // User canceled, do nothing
      }
    }
    
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Update layout ID and clear all elements
      updatedPages[pageIndex] = {
        ...updatedPages[pageIndex],
        layoutTemplateId: layoutId,
        layout: layoutId, // Update both layoutTemplateId and layout
        elements: [], // Clear all elements
        photoIds: [], // Clear photoIds
        photoPositions: {}, // Clear photoPositions
        photoSizePositions: {} // Clear photoSizePositions with an empty object
      };
      
      return updatedPages;
    });
    
    // Reset selected element since we've cleared the canvas
    setSelectedElement(null);
  };
  
  // Handle adding a new page
  const handleAddPage = () => {
    setPages(prevPages => [
      ...prevPages,
      {
        id: uuidv4(),
        pageNumber: prevPages.length + 1,
        layoutTemplateId: 'singlePhoto',
        layout: 'singlePhoto', // Set layout property
        elements: [],
        backgroundColor: albumSettings.backgroundColor,
        photoIds: [],
        photoPositions: {},
        photoSizePositions: {} as { [key: string]: { 
          x: number; 
          y: number; 
          width: number; 
          height: number; 
          rotation: number; 
          zIndex: number; 
        } }
      }
    ]);
    
    // Switch to the new page
    setCurrentPageIndex(pages.length);
  };
  
  // Handle deleting the current page
  const handleDeletePage = () => {
    if (pages.length <= 1) return; // Don't delete the last page
    
    setPages(prevPages => {
      const updatedPages = prevPages.filter((_, index) => index !== currentPageIndex);
      
      // Update page numbers
      return updatedPages.map((page, index) => ({
        ...page,
        pageNumber: index + 1
      }));
    });
    
    // Update current page index
    setCurrentPageIndex(prev => (prev === 0 ? 0 : prev - 1));
  };
  
  // Handle navigating to a different page
  const handlePageChange = (pageIndex: number) => {
    if (pageIndex >= 0 && pageIndex < pages.length) {
      setCurrentPageIndex(pageIndex);
    }
  };
  
  // Utility to get an available z-index for a new element
  const getNextZIndex = (): number => {
    if (!currentPage || currentPage.elements.length === 0) return 1;
    
    const highestZIndex = Math.max(...currentPage.elements.map(el => el.zIndex));
    return highestZIndex + 1;
  };
  
  // Handle element selection with z-index management
  const handleSelectElement = (elementId: string) => {
    setSelectedElement(elementId);
    
    // Bring the selected element to the front
    if (!currentPage) return;
    
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Find the selected element
      const elementIndex = updatedPages[pageIndex].elements.findIndex(
        el => el.id === elementId
      );
      
      if (elementIndex !== -1) {
        // Get current highest z-index
        const highestZIndex = Math.max(
          ...updatedPages[pageIndex].elements.map(el => el.zIndex)
        );
        
        // Only update if it's not already the highest
        if (updatedPages[pageIndex].elements[elementIndex].zIndex < highestZIndex) {
          // Create a copy of the elements array
          const updatedElements = [...updatedPages[pageIndex].elements];
          
          // Update the selected element's z-index to be the highest
          updatedElements[elementIndex] = {
            ...updatedElements[elementIndex],
            zIndex: highestZIndex + 1
          };
          
          // Update the page with the new elements array
          updatedPages[pageIndex] = {
            ...updatedPages[pageIndex],
            elements: updatedElements
          };
        }
      }
      
      return updatedPages;
    });
  };
  
  // Handle updating an element
  const handleUpdateElement = (updatedElement: PageElement) => {
    if (!currentPage) return;
    
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Find the element index
      const elementIndex = updatedPages[pageIndex].elements.findIndex(
        el => el.id === updatedElement.id
      );
      
      if (elementIndex !== -1) {
        // Update the element
        const updatedElements = [...updatedPages[pageIndex].elements];
        updatedElements[elementIndex] = updatedElement;
        
        // Update the page with the new elements array
        updatedPages[pageIndex] = {
          ...updatedPages[pageIndex],
          elements: updatedElements
        };
      }
      
      return updatedPages;
    });
  };
  
  // Handle deleting an element
  const handleDeleteElement = (elementId: string) => {
    if (!currentPage) return;
    
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Find the element to remove
      const elementToRemove = updatedPages[pageIndex].elements.find(el => el.id === elementId);
      
      // Remove the element from the elements array
      updatedPages[pageIndex] = {
        ...updatedPages[pageIndex],
        elements: updatedPages[pageIndex].elements.filter(el => el.id !== elementId)
      };
      
      // Also update photoIds if it's an image element
      if (elementToRemove?.type === 'image' && elementToRemove.imageId) {
        updatedPages[pageIndex].photoIds = updatedPages[pageIndex].photoIds.filter(
          id => id !== elementToRemove.imageId
        );
        
        // Also remove from photoPositions and photoSizePositions
        if (updatedPages[pageIndex].photoPositions[elementToRemove.imageId]) {
          const { [elementToRemove.imageId]: _, ...restPositions } = updatedPages[pageIndex].photoPositions;
          updatedPages[pageIndex].photoPositions = restPositions;
        }
        
        if (updatedPages[pageIndex].photoSizePositions?.[elementToRemove.imageId]) {
          const photoSizePositions = { ...updatedPages[pageIndex].photoSizePositions };
          delete photoSizePositions[elementToRemove.imageId];
          updatedPages[pageIndex].photoSizePositions = photoSizePositions;
        }
      }
      
      // Log for debugging
      // console.log('Updated page after element deletion:', updatedPages[pageIndex]);
      
      return updatedPages;
    });
    
    if (selectedElement === elementId) {
      setSelectedElement(null);
    }
  };
  
  // Handle auto-arranging photos in the current layout
  const autoArrangePhotos = () => {
    if (!currentPage) return;
    
    // Get layout configuration
    const layout = layoutTemplates.find(l => l.id === currentPage.layoutTemplateId);
    if (!layout) return;
    
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Get unused photos
      const unusedPhotos = getUnusedPhotos();
      
      // Prepare arrays for new elements
      const newElements: PageElement[] = [];
      const newPhotoIds: string[] = [];
      const newPhotoPositions: { [key: string]: string } = {};
      
      // First, try to keep existing photos if possible
      const existingPhotos = updatedPages[pageIndex].elements
        .filter(el => el.type === 'image' && el.imageId)
        .map(el => ({ 
          element: el, 
          photo: albumSettings.photos.find(p => p.id === el.imageId)
        }))
        .filter(item => item.photo) // Only keep items with valid photos
        .slice(0, layout.slots); // Limit to the number of available slots
      
      // Add existing photos to slots first
      existingPhotos.forEach((item, index) => {
        if (!item.photo || index >= layout.slotPositions.length) return;
        
        const slotPosition = layout.slotPositions[index];
        const slotNumber = index + 1;
        
        newElements.push({
          id: item.element.id,
          type: 'image',
          imageId: item.photo.id,
          imageUrl: item.photo.imageData,
          position: {
            x: slotPosition.x,
            y: slotPosition.y
          },
          size: {
            width: slotPosition.width,
            height: slotPosition.height
          },
          rotation: slotPosition.rotation || 0,
          zIndex: index + 1
        });
        
        newPhotoIds.push(item.photo.id);
        newPhotoPositions[item.photo.id] = `position-${slotNumber}`;
      });
      
      // Fill remaining slots with unused photos
      const slotsToFill = layout.slotPositions.length - existingPhotos.length;
      
      if (slotsToFill > 0 && unusedPhotos.length > 0) {
        const photosToAdd = unusedPhotos.slice(0, slotsToFill);
        
        photosToAdd.forEach((photo, index) => {
          const slotIndex = existingPhotos.length + index;
          if (slotIndex >= layout.slotPositions.length) return;
          
          const slotPosition = layout.slotPositions[slotIndex];
          const slotNumber = slotIndex + 1;
          
          newElements.push({
            id: uuidv4(),
            type: 'image',
            imageId: photo.id,
            imageUrl: photo.imageData,
            position: {
              x: slotPosition.x,
              y: slotPosition.y
            },
            size: {
              width: slotPosition.width,
              height: slotPosition.height
            },
            rotation: slotPosition.rotation || 0,
            zIndex: slotIndex + 1
          });
          
          newPhotoIds.push(photo.id);
          newPhotoPositions[photo.id] = `position-${slotNumber}`;
        });
      }
      
      // Update page with new elements
      updatedPages[pageIndex] = {
        ...updatedPages[pageIndex],
        elements: newElements,
        photoIds: newPhotoIds,
        photoPositions: newPhotoPositions
      };
      
      // Log for debugging
      // console.log('Auto-arranged photos with positions:', newPhotoPositions);
      
      return updatedPages;
    });
  };

  // Handle auto-arranging photos with confirmation
  const handleAutoArrangeClick = () => {
    // If there are existing photos, confirm before replacing them
    if (currentPage && currentPage.elements.length > 0) {
      if (window.confirm('Auto-arranging will replace the current layout. Continue?')) {
        autoArrangePhotos();
      }
    } else {
      // If no elements exist yet, just proceed
      autoArrangePhotos();
    }
  };

  // Clear notification after a few seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Get unused photos (those not used on current page)
  const getUnusedPhotos = () => {
    return albumSettings.photos.filter(photo => !usedPhotoIds.has(photo.id));
  };

  // Get photos used on other pages but not this one
  const getPhotosUsedElsewhere = () => {
    return albumSettings.photos.filter(photo => 
      !usedPhotoIds.has(photo.id) && 
      allUsedPhotoIds.has(photo.id)
    );
  };

  // Handle drop on canvas
  const handleCanvasDrop = (item: { id: string, imageUrl?: string }, position: { x: number, y: number }) => {
    if (!currentPage) return;
    
    // Find the photo data
    const photo = albumSettings.photos.find(p => p.id === item.id);
    if (!photo) return;
    
    // Get the current layout
    const layoutTemplate = layoutTemplates.find(l => l.id === currentPage.layoutTemplateId);
    if (!layoutTemplate) return;
    
    // Get currently used slots
    const usedSlotIndices = new Set<number>();
    currentPage.elements.forEach(element => {
      // Try to determine which slot this element is in
      if (element.type === 'image' && element.imageId) {
        const slotIndex = layoutTemplate.slotPositions.findIndex(
          slot => Math.abs(slot.x - element.position.x) < 5 && Math.abs(slot.y - element.position.y) < 5
        );
        if (slotIndex !== -1) {
          usedSlotIndices.add(slotIndex);
        }
      }
    });
    
    // Find the nearest available slot
    let nearestSlotIndex = -1;
    let nearestDistance = Infinity;
    
    layoutTemplate.slotPositions.forEach((slot, index) => {
      // Skip used slots
      if (usedSlotIndices.has(index)) return;
      
      // Calculate distance to this slot
      const distance = Math.sqrt(
        Math.pow(slot.x - position.x, 2) + 
        Math.pow(slot.y - position.y, 2)
      );
      
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestSlotIndex = index;
      }
    });
    
    // If no available slot, return
    if (nearestSlotIndex === -1) {
      // console.log('No available slots in this layout');
      setNotification(`This layout has no available slots. Try a different layout or add a new page.`);
      return;
    }
    
    // Get the selected slot
    const selectedSlot = layoutTemplate.slotPositions[nearestSlotIndex];
    const slotNumber = nearestSlotIndex + 1;
    
    // Create a new element in the nearest available slot
    const newElement: PageElement = {
      id: uuidv4(),
      type: 'image',
      imageId: photo.id,
      imageUrl: photo.imageData,
      position: { 
        x: selectedSlot.x, 
        y: selectedSlot.y
      },
      size: { 
        width: selectedSlot.width, 
        height: selectedSlot.height 
      },
      rotation: selectedSlot.rotation || 0,
      zIndex: getNextZIndex()
    };
    
    // Add the new element to the page
    setPages(prevPages => {
      const updatedPages = [...prevPages];
      const pageIndex = currentPageIndex;
      
      // Check if this photo already exists on the page
      const existingElementIndex = updatedPages[pageIndex].elements.findIndex(
        el => el.type === 'image' && el.imageId === photo.id
      );
      
      // If the photo is already on the page, update its position instead of adding a new element
      if (existingElementIndex !== -1) {
        const updatedElements = [...updatedPages[pageIndex].elements];
        updatedElements[existingElementIndex] = {
          ...updatedElements[existingElementIndex],
          position: newElement.position,
          size: newElement.size,
          rotation: newElement.rotation
        };
        
        // Also update the position name in photoPositions
        const updatedPhotoPositions = { ...updatedPages[pageIndex].photoPositions };
        updatedPhotoPositions[photo.id] = `position-${slotNumber}`;
        
        updatedPages[pageIndex] = {
          ...updatedPages[pageIndex],
          elements: updatedElements,
          photoPositions: updatedPhotoPositions
        };
      } else {
        // Add the element to the elements array
        const updatedElements = [...updatedPages[pageIndex].elements, newElement];
        
        // Add to photoIds if not already there
        let updatedPhotoIds = [...updatedPages[pageIndex].photoIds];
        if (!updatedPhotoIds.includes(photo.id)) {
          updatedPhotoIds.push(photo.id);
        }
        
        // Update photoPositions
        const updatedPhotoPositions = { ...updatedPages[pageIndex].photoPositions };
        updatedPhotoPositions[photo.id] = `position-${slotNumber}`;
        
        // Update the page
        updatedPages[pageIndex] = {
          ...updatedPages[pageIndex],
          elements: updatedElements,
          photoIds: updatedPhotoIds,
          photoPositions: updatedPhotoPositions
        };
      }
      
      // Log for debugging
      // console.log('Updated photoPositions after drop:', updatedPages[pageIndex].photoPositions);
      
      return updatedPages;
    });
  };
  
  // Handle photo drag start (simplified as most logic is handled by react-dnd)
  const handleDragStart = (photoId: string) => {
    // This function can remain minimal as react-dnd handles most of the drag state
    // console.log('Started dragging photo:', photoId);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div style={{ padding: '20px' }}>
        <h3>Page Customization</h3>
        <p>Customize your album pages by choosing layouts and arranging photos in predefined slots.</p>
        
        {/* Notification message */}
        {notification && (
          <div style={{
            backgroundColor: '#ff9800',
            color: 'white',
            padding: '8px 15px',
            borderRadius: '4px',
            marginBottom: '15px',
            animation: 'fadeIn 0.3s ease-in-out',
            position: 'relative'
          }}>
            {notification}
          </div>
        )}
        
        {/* Add an explanation of the slot-based design */}
        <div style={{
          padding: '8px 15px',
          backgroundColor: '#e1f5fe',
          borderRadius: '4px',
          marginBottom: '15px'
        }}>
          <p style={{ margin: '5px 0' }}>
            <strong>How it works:</strong> First choose a layout, then drag photos into the slots.
            Each layout has predefined photo positions, but you can resize photos within their slots.
          </p>
        </div>
        
        {/* Page navigation */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          marginBottom: '20px',
          padding: '10px',
          backgroundColor: '#f5f5f5',
          borderRadius: '8px'
        }}>
          <button 
            onClick={() => handlePageChange(currentPageIndex - 1)}
            disabled={currentPageIndex === 0}
            style={{
              padding: '8px 16px',
              backgroundColor: currentPageIndex === 0 ? '#f0f0f0' : '#e0e0e0',
              border: 'none',
              borderRadius: '4px',
              marginRight: '10px',
              cursor: currentPageIndex === 0 ? 'default' : 'pointer',
              opacity: currentPageIndex === 0 ? 0.5 : 1
            }}
          >
            Previous
          </button>
          
          <div style={{ margin: '0 15px' }}>
            <span style={{ fontWeight: 'bold' }}>
              Page {currentPage?.pageNumber || 1} of {pages.length}
            </span>
          </div>
          
          <button 
            onClick={() => handlePageChange(currentPageIndex + 1)}
            disabled={currentPageIndex === pages.length - 1}
            style={{
              padding: '8px 16px',
              backgroundColor: currentPageIndex === pages.length - 1 ? '#f0f0f0' : '#e0e0e0',
              border: 'none',
              borderRadius: '4px',
              marginRight: '10px',
              cursor: currentPageIndex === pages.length - 1 ? 'default' : 'pointer',
              opacity: currentPageIndex === pages.length - 1 ? 0.5 : 1
            }}
          >
            Next
          </button>
          
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
            <button 
              onClick={handleAddPage}
              style={{
                padding: '8px 16px',
                backgroundColor: '#4caf50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Add Page
            </button>
            
            <button 
              onClick={handleDeletePage}
              disabled={pages.length <= 1}
              style={{
                padding: '8px 16px',
                backgroundColor: pages.length <= 1 ? '#f0f0f0' : '#f44336',
                color: pages.length <= 1 ? '#888' : 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: pages.length <= 1 ? 'default' : 'pointer'
              }}
            >
              Delete Page
            </button>
            
            <button 
              onClick={() => goToStep && goToStep(3)} // Go to preview step
              style={{
                padding: '8px 16px',
                backgroundColor: '#2196f3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Preview Album
            </button>
          </div>
        </div>
        
        {/* Layout selection */}
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ marginBottom: '10px' }}>Choose Layout</h4>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '15px'
          }}>
            {layoutTemplates.map(layout => (
              <div 
                key={layout.id}
                onClick={() => handleLayoutChange(layout.id)}
                style={{
                  border: currentPage?.layoutTemplateId === layout.id 
                    ? '2px solid #4caf50' 
                    : '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '15px',
                  cursor: 'pointer',
                  backgroundColor: currentPage?.layoutTemplateId === layout.id 
                    ? '#f1f8e9' 
                    : 'white'
                }}
              >
                <div style={{ marginBottom: '10px' }}>
                  {layout.icon}
                </div>
                <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
                  {layout.name}
                </div>
                <div style={{ fontSize: '14px', color: '#666' }}>
                  {layout.description}
                </div>
              </div>
            ))}
          </div>
          
          {/* Auto-arrange button */}
          {currentPage && getUnusedPhotos().length > 0 && (
            <div style={{ marginTop: '15px', textAlign: 'center' }}>
              <button
                onClick={handleAutoArrangeClick}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#2196f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Auto-arrange with {getUnusedPhotos().length} unused photo{getUnusedPhotos().length !== 1 ? 's' : ''}
              </button>
            </div>
          )}
        </div>
        
        {/* Canvas and Photo Selection */}
        <div style={{ 
          display: 'flex', 
          gap: '20px',
          marginTop: '20px'
        }}>
          {/* Page Canvas - Now using the CanvasDropArea component */}
          <CanvasDropArea
            onDrop={handleCanvasDrop}
            backgroundColor={currentPage?.backgroundColor || albumSettings.backgroundColor || '#ffffff'}
            onClick={() => setSelectedElement(null)}
          >
            {/* Render elements on the canvas */}
            {currentPage?.elements.map(element => (
              <ResizableElement
                key={element.id}
                element={element}
                isSelected={selectedElement === element.id}
                onSelect={() => handleSelectElement(element.id)}
                onUpdate={handleUpdateElement}
                onDelete={() => handleDeleteElement(element.id)}
              />
            ))}
            
            {/* Instructions if empty */}
            {currentPage?.elements.length === 0 && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
                color: '#666',
                fontSize: '14px'
              }}>
                <p>Choose a layout and drag photos to the slots</p>
              </div>
            )}
          </CanvasDropArea>
          
          {/* Photo Selection Sidebar */}
          <div style={{
            width: '250px',
            height: '600px',
            overflowY: 'auto',
            padding: '15px',
            backgroundColor: '#f9f9f9',
            borderRadius: '4px',
            border: '1px solid #ddd'
          }}>
            <h4 style={{ marginBottom: '15px' }}>Available Photos</h4>
            
            {/* Photos already on this page */}
            {currentPage?.elements.filter(el => el.type === 'image').length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h5 style={{ 
                  fontSize: '14px', 
                  color: '#4caf50', 
                  marginBottom: '10px',
                  padding: '4px 8px',
                  backgroundColor: '#f1f8e9',
                  borderRadius: '4px',
                  fontWeight: 'bold'
                }}>
                  Photos on this page
                </h5>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(2, 1fr)', 
                  gap: '8px'
                }}>
                  {currentPage?.elements
                    .filter(el => el.type === 'image')
                    .map(el => (
                      <div
                        key={el.id}
                        onClick={() => handleSelectElement(el.id)}
                        style={{
                          border: selectedElement === el.id ? '2px solid #4caf50' : '1px solid #ddd',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          height: '60px',
                          overflow: 'hidden',
                          position: 'relative'
                        }}
                      >
                        <img
                          src={el.imageUrl}
                          alt="Photo"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover'
                          }}
                        />
                        <div style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          backgroundColor: '#4caf50',
                          color: 'white',
                          borderRadius: '50%',
                          width: '16px',
                          height: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '10px',
                          fontWeight: 'bold'
                        }}>
                          ✓
                        </div>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
            
            {/* Photos used on other pages */}
            {getPhotosUsedElsewhere().length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h5 style={{ 
                  fontSize: '14px', 
                  color: '#ff9800', 
                  marginBottom: '10px',
                  padding: '4px 8px',
                  backgroundColor: '#fff3e0',
                  borderRadius: '4px',
                  fontWeight: 'bold'
                }}>
                  Used on other pages
                </h5>
                <div>
                  {getPhotosUsedElsewhere().map(photo => (
                    <DraggablePhoto
                      key={photo.id}
                      photo={photo}
                      onDragStart={handleDragStart}
                      isUsed={true}
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Unused photos that can be added */}
            <div>
              <h5 style={{ 
                fontSize: '14px', 
                color: '#666', 
                marginBottom: '10px',
                padding: '4px 8px',
                backgroundColor: '#f5f5f5',
                borderRadius: '4px',
                fontWeight: 'bold'
              }}>
                Unused photos
              </h5>
              <div>
                {albumSettings.photos.filter(photo => 
                  !usedPhotoIds.has(photo.id) && 
                  !allUsedPhotoIds.has(photo.id)
                ).length === 0 ? (
                  <p style={{ fontSize: '14px', color: '#666', textAlign: 'center' }}>
                    No unused photos available
                  </p>
                ) : (
                  albumSettings.photos.filter(photo => 
                    !usedPhotoIds.has(photo.id) && 
                    !allUsedPhotoIds.has(photo.id)
                  ).map(photo => (
                    <DraggablePhoto
                      key={photo.id}
                      photo={photo}
                      onDragStart={handleDragStart}
                      isUsed={false}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Add helpful instructions at the bottom */}
        <div style={{ 
          marginTop: '20px', 
          padding: '15px', 
          backgroundColor: '#f0f7ff', 
          borderRadius: '8px',
          fontSize: '14px'
        }}>
          <h4 style={{ marginBottom: '10px' }}>Tips:</h4>
          <ul style={{ paddingLeft: '20px', lineHeight: '1.5' }}>
            <li>Select a layout template first to determine photo slots</li>
            <li>Drag photos from the sidebar into slots on the page</li>
            <li>Click on a photo to select it, then resize or rotate it</li>
            <li>Create multiple pages to organize more photos</li>
            <li>Use the Auto-arrange button to fill slots automatically</li>
            <li>Click the Preview Album button to see all pages in the flipbook</li>
          </ul>
        </div>
      </div>
    </DndProvider>
  );
};

export default PageCustomization; 