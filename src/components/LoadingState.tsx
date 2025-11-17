type LoadingStateProps = {
  srText?: string;
  size?: number;
  ringColor?: string;
  ringTrackColor?: string;
  backgroundColor?: string;
};

const LoadingState = ({
  srText = 'Loading…',
  size = 128,
  ringColor = '#667eea',
  ringTrackColor = 'rgba(102, 126, 234, 0.25)',
  backgroundColor = '#f8f9fa',
}: LoadingStateProps) => {
  const inset = 12;
  const ringWidth = 6;

  return (
    <>
      <div role="status" aria-busy="true" className="loading-container">
        <div className="logo-wrapper" style={{ width: size, height: size }}>
          <div className="spinner-ring" />
          <img
            src="/assets/icons/logos/oosht_o.svg"
            alt="Loading"
            className="logo"
            draggable={false}
          />
        </div>
        <span className="sr-only">{srText}</span>
      </div>
      <style jsx>{`
        .loading-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: ${backgroundColor};
          padding: 24px;
        }

        .logo-wrapper {
          position: relative;
        }

        .spinner-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: ${ringWidth}px solid ${ringTrackColor};
          border-top-color: ${ringColor};
          animation: spin 1.1s linear infinite;
        }

        .logo {
          position: absolute;
          inset: ${inset}px;
          width: calc(100% - ${inset * 2}px);
          height: calc(100% - ${inset * 2}px);
          object-fit: contain;
          filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.15));
          animation: pulse 1.6s ease-in-out infinite;
          user-select: none;
        }

        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { transform: scale(0.98); }
          50% { transform: scale(1.04); }
        }
      `}</style>
    </>
  );
};

export default LoadingState;



