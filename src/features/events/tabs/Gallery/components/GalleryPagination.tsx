/**
 * Gallery Pagination Component
 */

import React from 'react';

interface GalleryPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export const GalleryPagination: React.FC<GalleryPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  onPrevious,
  onNext
}) => {
  const paginationStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '20px',
    gap: '10px',
  };

  const paginationButtonStyle: React.CSSProperties = {
    padding: '8px 12px',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background-color 0.2s ease',
  };

  const paginationButtonActiveStyle: React.CSSProperties = {
    backgroundColor: '#4CAF50',
    color: 'white',
    borderColor: '#4CAF50',
  };

  const paginationButtonDisabledStyle: React.CSSProperties = {
    backgroundColor: '#f5f5f5',
    color: '#ccc',
    cursor: 'not-allowed',
    borderColor: '#e0e0e0',
  };

  const paginationInfoStyle: React.CSSProperties = {
    fontSize: '14px',
    color: '#666',
    margin: '0 10px',
  };

  if (totalPages <= 1) return null;

  return (
    <div style={paginationStyle}>
      <button
        style={{
          ...paginationButtonStyle,
          ...(currentPage === 1 ? paginationButtonDisabledStyle : {})
        }}
        onClick={onPrevious}
        disabled={currentPage === 1}
      >
        ← Previous
      </button>
      
      <div style={paginationInfoStyle}>
        Page {currentPage} of {totalPages}
      </div>
      
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
        const shouldShow = 
          page === 1 || 
          page === totalPages || 
          Math.abs(page - currentPage) <= 1;
        
        if (!shouldShow) {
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
              ...paginationButtonStyle,
              ...(page === currentPage ? paginationButtonActiveStyle : {})
            }}
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        );
      })}
      
      <button
        style={{
          ...paginationButtonStyle,
          ...(currentPage === totalPages ? paginationButtonDisabledStyle : {})
        }}
        onClick={onNext}
        disabled={currentPage === totalPages}
      >
        Next →
      </button>
    </div>
  );
};

