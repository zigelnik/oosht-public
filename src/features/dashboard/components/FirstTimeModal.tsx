import React, { useState } from 'react';
import { useRouter } from 'next/router';
import styles from './FirstTimeModal.module.css';

interface FirstTimeModalProps {
  onClose: () => void;
  firstEventId?: string | null;
}

const FirstTimeModal: React.FC<FirstTimeModalProps> = ({ onClose, firstEventId }) => {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const slides = [
    {
      title: 'ברוכים הבאים ל- Oosht',
      subtitle: 'פלטפורמת אלבום דיגיטלי ולייב צ׳אט הראשונה מסוגה',
      imageSrc: '/assets/illustrations/onboarding/phones_banner.svg',
    },
    {
      title: 'איך זה עובד?',
      subtitle: '',
      imageSrc: '/assets/illustrations/onboarding/rollup_banner.svg',
    },
    {
      title: 'לפני שהאירוע מתחיל',
      subtitle: 'השתמשו במערכת החכמה שלנו, עיצבו והגדירו את מסך הכניסה ללייב צ׳אט שלכם',
      imageSrc: '/assets/illustrations/onboarding/last_banner.svg',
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
      <div className={`${styles.modalContent} ${step === 2 ? styles.smallModal : ''}`}>
        <button className={styles.closeButton} onClick={onClose} aria-label="close">
          ×
        </button>

        {step === 0 ? (
          <div className={styles.firstSlide}>
            <div className={styles.imageSection}>
              <img src="/assets/illustrations/onboarding/phones_banner.svg" alt="Phones banner" className={styles.phonesImage} />
            </div>
            <div className={styles.textSection}>
              <h2 className={styles.welcomeTitle}>
                <span className={styles.welcomeRegular}>ברוכים הבאים ל- </span>
                <span className={styles.brandName}>Oosht</span>
              </h2>
              <p className={styles.subtitle} style={{ whiteSpace: 'pre-line' }}>
                {slides[0].subtitle}
              </p>
              <p className={styles.description} style={{ whiteSpace: 'pre-line' }}>
                כשאתם משתמשים ב־<span className={styles.brandName}>Oosht</span>, האורחים שלכם זוכים
                לחוויה דיגיטלית יוצאת דופן.
                <br />זה לא רק אירוע שנשמר בזיכרון אלא גם בתמונות, ובהודעות.
                <br />התמונות שהאורחים מצלמים – <span className={styles.brandName}>נשמרות</span>
                <br />הברכות והתגובות שהם כותבים – <span className={styles.brandName}>נשמרות</span>
                <br />
                <br />וכל זה נאסף במיוחד עבורכם לאלבום דיגיטלי ייחודי, שיישאר אתכם לנצח.
              </p>
            </div>
          </div>
        ) : step === 1 ? (
          <div className={styles.secondSlide}>
            <div className={styles.imageSection}>
              <img src="/assets/illustrations/onboarding/rollup_banner.svg" alt="Rollup banner" className={styles.bannerImage} />
            </div>
            <div className={styles.textSection}>
              <h2 className={styles.welcomeTitle} style={{ fontSize: '60px' }}>
                איך זה עובד?
              </h2>

              <div>
                <h3 className={styles.stepSubtitle}>סורקים את ה - QR</h3>
                <p className={styles.stepDescription}>האורחים סורקים את קוד ה -QR ונכנסים לפלטפורמה</p>
              </div>

              <div>
                <h3 className={styles.stepSubtitle}>משתתפים</h3>
                <p className={styles.stepDescription}>מעלים תמונות, מתכתבים בצ׳אט והכל נשמר</p>
              </div>

              <div>
                <h3 className={styles.stepSubtitle}>הכל נשמר</h3>
                <p className={styles.stepDescription}>נוצר לכם אלבום דיגיטלי ראשון מסוגו הכולל לייב צ׳אט</p>
              </div>
            </div>
          </div>
        ) : step === 2 ? (
          <div className={styles.thirdSlide}>
            <h2 className={styles.welcomeTitle} style={{ fontSize: '60px' }}>
              לפני שהאירוע מתחיל
            </h2>
            <p className={styles.subtitle} style={{ whiteSpace: 'pre-line', fontSize: '26px', maxWidth: '800px' }}>
              השתמשו במערכת החכמה שלנו, עיצבו והגדירו את מסך הכניסה ללייב צ׳אט שלכם
            </p>
            <div className={styles.secondSlide} style={{ maxWidth: '100%' }}>
              <div className={styles.imageSection}>
                <img src="/assets/illustrations/onboarding/last_banner.svg" alt="last banner" className={styles.thirdBanner} />
              </div>
              <div className={styles.thirdList}>
                {['תמונת רקע', 'גופנים', 'תבניות', 'צבעים'].map((text) => (
                  <div key={text} className={styles.thirdItem}>
                    <img src="/assets/icons/leftarrow.svg" alt="arrow" className={styles.arrowIcon} />
                    {text}
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.btnGroup}>
              <button
                className={styles.secondaryBtn}
                onClick={() => {
                  onClose();
                  router.push('/dashboard');
                }}
              >
                מעבר לדף הבית
              </button>
              {firstEventId && (
                <button
                  className={styles.primaryBtn}
                  onClick={() => {
                    onClose();
                    router.push(`/events/${firstEventId}`);
                  }}
                >
                  מעבר לחלון העיצוב
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <h2 className={styles.title}>{slides[step].title}</h2>
            <div className={styles.imageContainer}>
              <img src={slides[step].imageSrc} alt={slides[step].title} style={{ width: '100%' }} />
            </div>
            <p className={styles.subtitle} style={{ whiteSpace: 'pre-line' }}>
              {slides[step].subtitle}
            </p>
          </>
        )}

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

        {step !== 2 && (
          <button onClick={next} className={styles.nextButton}>
            {step === slides.length - 1 ? ' סיום' : 'הבא'}
          </button>
        )}
      </div>
    </div>
  );
};

export default FirstTimeModal; 