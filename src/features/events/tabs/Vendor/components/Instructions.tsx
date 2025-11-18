/**
 * Instructions Component
 */

import React from 'react';
import styles from '../../../styles.module.css';

export const Instructions: React.FC = () => {
  return (
    <div className={styles.infoBox}>
      <h4 className={styles.infoTitle}>איך זה עובד?</h4>
      <ol className={styles.infoList}>
        <li>הזן את כתובת הדוא"ל של הספק ולחץ "שלח הזמנה"</li>
        <li>הספק יקבל דוא"ל עם קישור מאובטח</li>
        <li>הספק לוחץ על הקישור ונכנס/נרשם למערכת</li>
        <li>לאחר האישור, הספק יצטרף לאירוע שלך</li>
        <li>הספק יכול להעלות תמונות ותכנים לאירוע</li>
      </ol>
      <p className={styles.infoNote}>
        <strong>שים לב:</strong> ההזמנה תפוג אחרי 24 שעות.
      </p>
    </div>
  );
};

