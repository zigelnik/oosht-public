import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<VendorEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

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
      console.log('📊 Fetching events for userId:', user.uid);
      const response = await fetch(`/api/vendor/events?userId=${user.uid}`);
      console.log('📊 Response status:', response.status);
      
      const data = await response.json();
      console.log('📊 Response data:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load events');
      }
      
      setEvents(data.events || []);
      console.log('📊 Events loaded:', data.events?.length || 0);
    } catch (err: any) {
      console.error('❌ Error loading vendor events:', err);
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
      console.log('🔍 DEBUG INFO:', data);
      alert('Debug info logged to console! Press F12 to view.');
    } catch (err) {
      console.error('Debug error:', err);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let userCredential;
      
      if (isLogin) {
        // Sign in
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Sign up
        if (!name.trim()) {
          setError('Please enter your name');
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
      await loadVendorEvents();
      
    } catch (err: any) {
      console.error('Authentication error:', err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Email already in use. Please sign in instead.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password');
      } else if (err.code === 'auth/user-not-found') {
        setError('No account found with this email');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters');
      } else {
        setError(err.message || 'Authentication failed');
      }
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
        <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
          <div className="max-w-7xl mx-auto px-4 py-8">

          {/* Events List */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">האירועים שלי</h2>
              <button
                onClick={showDebugInfo}
                className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 rounded transition-colors"
                title="Show debug information"
              >
                🔍 Debug
              </button>
            </div>
            
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}

            {loadingEvents ? (
              <div className="text-center py-8 text-gray-600">טוען אירועים...</div>
            ) : events.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">אין לך אירועים כרגע</p>
                <p className="text-sm text-gray-500">
                  אתה תוכל לראות כאן אירועים אליהם הוזמנת כספק
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {events.map((event) => (
                  <div
                    key={event.id}
                    onClick={() => router.push(`/vendor/${event.id}`)}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      {event.name}
                    </h3>
                    <p className="text-gray-600 text-sm mb-1">
                      📅 {formatDate(event.date)}
                    </p>
                    <p className="text-gray-600 text-sm mb-3">
                      📍 {event.location}
                    </p>
                    <div className="text-blue-600 text-sm font-medium">
                      לחץ לצפייה והעלאת תמונות →
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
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
              setError('');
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

