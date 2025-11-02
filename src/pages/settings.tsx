import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import AppLayout from '@/components/layouts/AppLayout';
import { auth } from '@/lib/firebaseConfig';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
// Import your Authenticated Layout if you have one
// import AuthenticatedLayout from '@/components/layouts/AuthenticatedLayout';

const SettingsPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('account');
  
  // Password update states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState({ text: '', isError: false });
  
  // Support form states
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  // Handle password update
  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage({ text: '', isError: false });
    
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ text: 'New passwords do not match', isError: true });
      return;
    }
    
    if (newPassword.length < 6) {
      setPasswordMessage({ text: 'Password must be at least 6 characters', isError: true });
      return;
    }
    
    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(
        user?.email || '', 
        currentPassword
      );
      
      await reauthenticateWithCredential(auth.currentUser!, credential);
      await updatePassword(auth.currentUser!, newPassword);
      
      // Clear form and show success message
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage({ text: 'Password updated successfully', isError: false });
    } catch (error: any) {
      setPasswordMessage({ 
        text: error.message || 'Failed to update password', 
        isError: true 
      });
    }
  };

  // Handle support form submission
  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Here you would typically send the support request to your backend
    // console.log('Support request:', { email: user?.email, subject: supportSubject, message: supportMessage });
    
    // Show success message and reset form
    setSupportSubject('');
    setSupportMessage('');
    setSupportSubmitted(true);
    
    // Reset success message after 5 seconds
    setTimeout(() => setSupportSubmitted(false), 5000);
  };

  if (loading || !user) {
    return <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />;
  }

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <AppLayout>
      <div className="settings-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h1 className="text-2xl font-bold mb-6">Settings</h1>
        
        {/* Navigation Tabs */}
        <div className="settings-tabs mb-6">
          <ul className="flex border-b">
            <li className={`mr-4 ${activeTab === 'account' ? 'border-b-2 border-blue-500 font-semibold' : ''}`}>
              <button 
                onClick={() => setActiveTab('account')}
                className="py-2 px-1"
              >
                Account Settings
              </button>
            </li>
            <li className={`mr-4 ${activeTab === 'support' ? 'border-b-2 border-blue-500 font-semibold' : ''}`}>
              <button 
                onClick={() => setActiveTab('support')}
                className="py-2 px-1"
              >
                Support
              </button>
            </li>
          </ul>
        </div>
        
        {/* Account Settings */}
        {activeTab === 'account' && (
          <div className="account-settings">
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">Profile Information</h2>
              <div className="bg-gray-50 p-4 rounded">
                <p><strong>Email:</strong> {user.email}</p>
                {/* Display other user information as needed */}
              </div>
            </div>
            
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-4">Change Password</h2>
              <form onSubmit={handlePasswordUpdate} className="space-y-4 bg-white p-4 border rounded">
                <div>
                  <label className="block mb-1">Current Password</label>
                  <input 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                  />
                </div>
                
                <div>
                  <label className="block mb-1">New Password</label>
                  <input 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                  />
                </div>
                
                <div>
                  <label className="block mb-1">Confirm New Password</label>
                  <input 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                  />
                </div>
                
                {passwordMessage.text && (
                  <div className={`p-2 rounded ${passwordMessage.isError ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {passwordMessage.text}
                  </div>
                )}
                
                <button 
                  type="submit" 
                  className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>
        )}
        
        {/* Support */}
        {activeTab === 'support' && (
          <div className="support-section">
            <h2 className="text-xl font-semibold mb-4">Contact Support</h2>
            
            {supportSubmitted ? (
              <div className="bg-green-100 text-green-700 p-4 rounded mb-4">
                Your support request has been submitted. We'll get back to you soon.
              </div>
            ) : (
              <form onSubmit={handleSupportSubmit} className="space-y-4 bg-white p-4 border rounded">
                <div>
                  <label className="block mb-1">Subject</label>
                  <input 
                    type="text" 
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    className="w-full p-2 border rounded"
                    required
                  />
                </div>
                
                <div>
                  <label className="block mb-1">Message</label>
                  <textarea 
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    className="w-full p-2 border rounded h-32"
                    required
                  />
                </div>
                
                <button 
                  type="submit" 
                  className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded"
                >
                  Submit Request
                </button>
              </form>
            )}
            
            <div className="mt-6 bg-gray-50 p-4 rounded">
              <h3 className="font-semibold mb-2">Other Ways to Contact Us</h3>
              <p>Email: support@example.com</p>
              <p>Phone: (123) 456-7890</p>
              <p>Hours: Monday-Friday, 9am-5pm</p>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
    // </AuthenticatedLayout>
  );
};

export default SettingsPage; 