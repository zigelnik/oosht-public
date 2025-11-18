/**
 * Invite Form Component
 */

import React from 'react';
import styles from '../../../styles.module.css';

interface InviteFormProps {
  vendorEmail: string;
  loading: boolean;
  error: string | null;
  success: string | null;
  onEmailChange: (email: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const InviteForm: React.FC<InviteFormProps> = ({
  vendorEmail,
  loading,
  error,
  success,
  onEmailChange,
  onSubmit
}) => {
  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>הזמן ספק</h3>
      <p className={styles.sectionDescription}>
        שלח הזמנה לספק בדוא"ל. הספק יקבל קישור להצטרפות לאירוע.
      </p>

      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      {success && (
        <div className={styles.successMessage}>
          {success}
        </div>
      )}

      <form onSubmit={onSubmit} className={styles.form}>
        <div className={styles.formGroup}>
          <label htmlFor="vendorEmail" className={styles.label}>
            כתובת דוא"ל של הספק
          </label>
          <div className={styles.inputGroup}>
            <input
              type="email"
              id="vendorEmail"
              value={vendorEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="vendor@example.com"
              className={styles.input}
              disabled={loading}
              dir="ltr"
            />
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={loading || !vendorEmail.trim()}
            >
              {loading ? 'שולח...' : 'שלח הזמנה'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

