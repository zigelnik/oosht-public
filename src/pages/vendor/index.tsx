import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebaseConfig';
import { useAuth } from '@/hooks/useAuth';
import VendorNav from '@/components/vendor/VendorNav';

interface VendorEvent {
  id: string;
  name: string;
  date: any;
  location: string;
}

export default function VendorPortal() {
  const router = useRouter();
  const { redirect } = router.query;
  const { user, loading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<VendorEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [activeTab, setActiveTab] = useState<'events' | 'settings'>('events');

  useEffect(() => {
    if (!authLoading && user) {
      // If there's a redirect parameter, redirect after login
      if (redirect && typeof redirect === 'string') {
        router.push(redirect);
      } else {
        loadVendorEvents();
      }
    }
  }, [user, authLoading, redirect]);

  const loadVendorEvents = async () => {
    if (!user?.uid) return;
    
    setLoadingEvents(true);
    setError(null);
    try {
      // console.log('📊 Fetching events for userId:', user.uid);
      const response = await fetch(`/api/vendor/events?userId=${user.uid}`);
      // console.log('📊 Response status:', response.status);
      
      const data = await response.json();
      // console.log('📊 Response data:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load events');
      }
      
      setEvents(data.events || []);
      // console.log('📊 Events loaded:', data.events?.length || 0);
    } catch (err: any) {
      // console.error('❌ Error loading vendor events:', err);
      setError(err.message || 'Failed to load your events');
    } finally {
      setLoadingEvents(false);
    }
  };

  const showDebugInfo = async () => {
    if (!user?.uid) return;
    
    try {
      const response = await fetch(`/api/vendor/debug?userId=${user.uid}`);
      const data = await response.json();
      // console.log('🔍 DEBUG INFO:', data);
      alert('Debug info logged to console! Press F12 to view.');
    } catch (err) {
      // console.error('Debug error:', err);
    }
  };

  const getAuthErrorMessage = (errorCode: string, isLogin: boolean): string => {
    const errorMessages: Record<string, string> = {
      // Login errors
      'auth/user-not-found': 'לא נמצא חשבון עם כתובת דוא"ל זו. אנא ודא שהזנת את הכתובת הנכונה או הירשם.',
      'auth/wrong-password': 'הסיסמה שגויה. אנא נסה שוב או לחץ על "שכחתי סיסמה".',
      'auth/invalid-email': 'כתובת הדוא"ל אינה תקינה. אנא הזן כתובת דוא"ל תקינה.',
      'auth/user-disabled': 'החשבון הושבת. אנא פנה למנהל המערכת.',
      'auth/too-many-requests': 'יותר מדי ניסיונות התחברות. אנא נסה שוב מאוחר יותר.',
      'auth/network-request-failed': 'שגיאת רשת. אנא בדוק את החיבור לאינטרנט ונסה שוב.',
      
      // Signup errors
      'auth/email-already-in-use': 'כתובת דוא"ל זו כבר רשומה במערכת. אנא התחבר במקום זאת.',
      'auth/weak-password': 'הסיסמה חלשה מדי. אנא השתמש בסיסמה עם לפחות 6 תווים.',
      'auth/invalid-password': 'הסיסמה אינה תקינה. אנא השתמש בסיסמה עם לפחות 6 תווים.',
      'auth/operation-not-allowed': 'סוג ההתחברות הזה אינו מופעל. אנא פנה למנהל המערכת.',
      
      // General errors
      'auth/requires-recent-login': 'נדרשת התחברות מחדש. אנא התנתק והתחבר שוב.',
      'auth/expired-action-code': 'קוד הפעולה פג תוקף. אנא נסה שוב.',
      'auth/invalid-action-code': 'קוד הפעולה אינו תקין. אנא נסה שוב.',
    };

    // Handle invalid-credential (newer Firebase versions use this for both wrong password and user not found)
    if (errorCode === 'auth/invalid-credential' || errorCode === 'auth/invalid-login-credentials') {
      if (isLogin) {
        return 'כתובת הדוא"ל או הסיסמה שגויים. אנא בדוק את הפרטים ונסה שוב.';
      }
    }

    // If we have a specific message, use it
    if (errorMessages[errorCode]) {
      return errorMessages[errorCode];
    }

    // Default messages based on context
    if (isLogin) {
      return 'שגיאה בהתחברות. אנא ודא שהזנת את כתובת הדוא"ל והסיסמה הנכונים ונסה שוב.';
    } else {
      return 'שגיאה בהרשמה. אנא ודא שכל השדות מלאים ונסה שוב.';
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let userCredential;
      
      if (isLogin) {
        // Sign in
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Sign up
        if (!name.trim()) {
          setError('אנא הזן את שמך המלא');
          setLoading(false);
          return;
        }
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Create user document
        const userDocRef = doc(db, 'users', userCredential.user.uid);
        await setDoc(userDocRef, {
          name: name.trim(),
          email: email.toLowerCase().trim(),
          role: 'vendor',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Check if user has any vendor memberships
      try {
        await loadVendorEvents();
      } catch (loadError: any) {
        // If loading events fails, don't fail the entire auth process
        console.error('Error loading vendor events after auth:', loadError);
        // User is still authenticated, just events didn't load
      }
      
    } catch (err: any) {
      console.error('Authentication error:', err);
      
      // Extract error code from various possible formats
      let errorCode = '';
      
      // Try direct code property (most common)
      if (err?.code) {
        errorCode = err.code;
      }
      // Try nested error code
      else if (err?.error?.code) {
        errorCode = err.error.code;
      }
      // Try extracting from error message (Firebase sometimes puts code in message)
      else if (err?.message) {
        // Match patterns like "auth/invalid-credential" or "Firebase: Error (auth/invalid-credential)"
        // Also handles patterns like "FirebaseError: Firebase: Error (auth/invalid-credential)"
        const match = err.message.match(/(?:auth\/[a-z-]+)/i);
        if (match) {
          errorCode = match[0];
        }
      }
      
      // Try to extract from error string representation
      if (!errorCode && err?.toString) {
        const errorString = err.toString();
        const match = errorString.match(/(?:auth\/[a-z-]+)/i);
        if (match) {
          errorCode = match[0];
        }
      }
      
      // Also check for custom error code format
      if (!errorCode && err?.errorCode) {
        errorCode = err.errorCode;
      }
      
      console.log('Extracted error code:', errorCode, 'Error type:', typeof err, 'Error keys:', Object.keys(err || {}));
      
      // Get user-friendly error message
      const errorMessage = getAuthErrorMessage(errorCode, isLogin);
      setError(errorMessage);
      
      // Prevent error from bubbling up
      return;
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: any) => {
    if (!date) return '';
    try {
      const dateObj = date.toDate ? date.toDate() : new Date(date);
      return dateObj.toLocaleDateString('he-IL', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    } catch (err) {
      return '';
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-gray-600">טוען...</div>
      </div>
    );
  }

  // If user is logged in, show vendor dashboard
  if (user) {
    return (
      <>
        <VendorNav />
        <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50" dir="rtl">
          <div className="max-w-7xl mx-auto px-4 py-8">

          {/* Tabs */}
          <div className="flex gap-4 mb-6 border-b-2 border-gray-200">
            <button
              onClick={() => setActiveTab('events')}
              className={`pb-3 px-6 text-lg font-semibold transition-all ${
                activeTab === 'events'
                  ? 'text-blue-600 border-b-3 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              style={{
                borderBottomWidth: activeTab === 'events' ? '3px' : '0',
                borderBottomColor: activeTab === 'events' ? '#2563eb' : 'transparent',
                marginBottom: '-2px'
              }}
            >
              📅 האירועים שלי
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`pb-3 px-6 text-lg font-semibold transition-all ${
                activeTab === 'settings'
                  ? 'text-blue-600 border-b-3 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              style={{
                borderBottomWidth: activeTab === 'settings' ? '3px' : '0',
                borderBottomColor: activeTab === 'settings' ? '#2563eb' : 'transparent',
                marginBottom: '-2px'
              }}
            >
              ⚙️ הגדרות
            </button>
          </div>

          {activeTab === 'events' ? (
            /* Events List */
            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">האירועים שלי</h2>
                <button
                  onClick={showDebugInfo}
                  className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors border border-gray-200"
                  title="Show debug information"
                >
                  🔍 Debug
                </button>
              </div>
            
            {error && (
              <div className="mb-6 text-red-700 text-sm" style={{ textAlign: 'center' }} dir="rtl">
                ⚠️ {error}
              </div>
            )}

            {loadingEvents ? (
              <div className="text-center py-16">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                <p className="text-gray-600 mt-4">טוען אירועים...</p>
              </div>
            ) : events.length === 0 ? (
              <div className="text-center py-16">
                <div className="mb-4 text-6xl">📅</div>
                <p className="text-xl text-gray-700 font-semibold mb-2">אין לך אירועים כרגע</p>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  אתה תוכל לראות כאן אירועים אליהם הוזמנת כספק
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {events.map((event) => (
                  <div
                    key={event.id}
                    onClick={() => router.push(`/vendor/${event.id}`)}
                    className="group bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 rounded-xl p-6 hover:border-blue-400 hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">
                          {event.name}
                        </h3>
                      </div>
                      <div className="bg-blue-100 text-blue-600 rounded-full p-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-gray-600 text-sm">
                        <span className="text-lg ml-2">📅</span>
                        <span>{formatDate(event.date)}</span>
                      </div>
                      <div className="flex items-center text-gray-600 text-sm">
                        <span className="text-lg ml-2">📍</span>
                        <span>{event.location}</span>
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                      <span className="text-blue-600 text-sm font-semibold group-hover:text-blue-700 transition-colors">
                        צפייה והעלאת תמונות
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>
          ) : (
            /* Settings Tab */
            <VendorSettings user={user} />
          )}
          </div>
        </div>
      </>
    );
  }

  // If not logged in, show login/signup form
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">פורטל ספקים</h1>
          <p className="text-gray-600">
            {isLogin ? 'התחבר לחשבון שלך' : 'צור חשבון חדש'}
          </p>
        </div>
        
        <Link href="/login" className="text-xs text-gray-300 hover:text-gray-400 transition-colors" style={{ position: 'fixed', bottom: '10px', right: '10px', opacity: 0.8, zIndex: 10 }}>
          מעבר לכניסת מנהלי אירועים
        </Link>

        {error && (
          <div className="mb-4 text-red-700 text-sm" style={{ textAlign: 'center' }} dir="rtl">
            <span>⚠️ {error}</span>
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
            
            <div style={{ textAlign: 'center' }}> 
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                שם מלא
              </label>
              <input
                type="text"
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-1/4 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required={!isLogin}
                dir="rtl"
              />
            </div>
          )}

          <div style={{ textAlign: 'center' }}>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              אימייל
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-1/4 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              dir="ltr"
            />
          </div>

          <div style={{ textAlign: 'center' }}>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              סיסמה
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-1/4 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              minLength={6}
              dir="ltr"
            />
          </div>

<div style={{ textAlign: 'center' }}>

          <button
            type="submit"
            disabled={loading}
            className="w-1/4 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
            {loading ? 'מעבד...' : isLogin ? 'התחבר' : 'הירשם'}
          </button>
            </div>
        </form>

         <div style={{marginTop: '10px' }} className="mt-6 text-center">
           <button
             onClick={() => {
               setIsLogin(!isLogin);
               setError(null);
             }}
             className="text-blue-600 hover:text-blue-700 text-sm"
           >
             {isLogin ? 'אין לך חשבון? הירשם כאן' : 'יש לך חשבון? התחבר כאן'}
           </button>
         </div>
      </div>
    </div>
  );
}

// VendorSettings Component
function VendorSettings({ user }: { user: any }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validation
    if (newPassword.length < 6) {
      setError('הסיסמה החדשה חייבת להכיל לפחות 6 תווים');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('הסיסמאות החדשות אינן תואמות');
      return;
    }

    if (currentPassword === newPassword) {
      setError('הסיסמה החדשה זהה לסיסמה הנוכחית');
      return;
    }

    setLoading(true);

    try {
      if (!auth.currentUser || !user.email) {
        throw new Error('User not authenticated');
      }

      // Reauthenticate user before changing password
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);

      // Update password
      await updatePassword(auth.currentUser, newPassword);

      setSuccess('הסיסמה שונתה בהצלחה!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      console.error('Password change error:', err);
      if (err.code === 'auth/wrong-password') {
        setError('הסיסמה הנוכחית שגויה');
      } else if (err.code === 'auth/weak-password') {
        setError('הסיסמה החדשה חלשה מדי');
      } else if (err.code === 'auth/requires-recent-login') {
        setError('נדרשת התחברות מחדש. אנא התנתק והתחבר שוב');
      } else {
        setError(err.message || 'שגיאה בשינוי הסיסמה');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{textAlign:'right'}} className="bg-white rounded-xl shadow-lg p-8 max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">שינוי סיסמה</h2>
      
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          ⚠️ {error}
        </div>
      )}
      
      {success && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
          ✓ {success}
        </div>
      )}

      <form onSubmit={handleChangePassword} className="space-y-6">
        <div style={{textAlign:'right'}}>
          <label className="block text-sm font-semibold text-gray-700 mb-2 text-right">
            סיסמה נוכחית
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-1/4 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
            required
            minLength={6}
            dir="ltr"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2 text-right">
            סיסמה חדשה
          </label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-1/4 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
            required
            minLength={6}
            dir="ltr"
          />
          <p className="text-xs text-gray-500 mt-1 text-right">לפחות 6 תווים</p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2 text-right">
            אימות סיסמה חדשה
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-1/4 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
            required
            minLength={6}
            dir="ltr"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-1/4 py-3 px-6 rounded-lg text-white font-bold text-lg transition-all ${
            loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg'
          }`}
        >
          {loading ? 'משנה סיסמה...' : 'שנה סיסמה'}
        </button>
      </form>
    </div>
  );
}

