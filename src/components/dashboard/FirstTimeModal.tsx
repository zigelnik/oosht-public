import React, { useState } from 'react';
import styles from './FirstTimeModal.module.css';

interface FirstTimeModalProps {
  onClose: () => void;
}

const FirstTimeModal: React.FC<FirstTimeModalProps> = ({ onClose }) => {
  const [step, setStep] = useState(0);

  const slides = [
    {
      title: 'ברוכים הבאים ל- Oosht',
      description:
        'פלטפורמת אלבום דיגיטלי ולייב צ׳אט הראשונה מסוגה\nכשהאורחים משתמשים ב-Oosht, האורחים שלכם זוכים לחוויה דיגיטלית יוצאת דופן. זה לא רק אירוע שנשמר בזיכרון אלא גם בתמונות, ובחוויות',
      imageSrc: '/assets/party.svg',
    },
    {
      title: 'איך זה עובד?',
      description:
        'סורקים את ה-QR – האורחים סורקים את קוד ה-QR ונכנסים לפלטפורמה\n\nמשתתפים – מעלים תמונות, מתכתבים בצ׳אט והכל נשמר\n\nהכל נשמר – נוצר לכם אלבום דיגיטלי ראשון מסוגו הכולל לייב צ׳אט',
      imageSrc: '/assets/globe.svg',
    },
    {
      title: 'בואו נתחיל!',
      description: 'מוכנים לראות מה קורה באירוע שלכם עכשיו? לחצו על כפתור ״הבנתי״ והתחילו לגלוש בדשבורד שלכם',
      imageSrc: '/assets/plus.svg',
    },
  ];

  const next = () => {
    if (step < slides.length - 1) {
      setStep(step + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <button className={styles.closeButton} onClick={onClose} aria-label="close">
          ×
        </button>

        <h2 className={styles.title}>{slides[step].title}</h2>
        <div className={styles.imageContainer}>
          <img src={slides[step].imageSrc} alt={slides[step].title} style={{ width: '100%' }} />
        </div>
        <p className={styles.description} style={{ whiteSpace: 'pre-line' }}>
          {slides[step].description}
        </p>

        {/* Vertical nav dots */}
        <div className={styles.navDots}>
          {slides.map((_, idx) => (
            <span
              key={idx}
              className={`${styles.navDot} ${idx === step ? styles.navDotActive : ''}`}
              onClick={() => setStep(idx)}
            />
          ))}
        </div>

        <button onClick={next} className={styles.nextButton}>
          {step === slides.length - 1 ? 'הבנתי' : 'הבא'}
        </button>
      </div>
    </div>
  );
};

export default FirstTimeModal; 