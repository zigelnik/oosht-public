import type { NextPage } from 'next';
import { useAuth } from '@/hooks/useAuth'; // Adjust path if necessary
import { useRouter } from 'next/router';
import { useEffect } from 'react';
// Import your Authenticated Layout if you have one
// import AuthenticatedLayout from '@/components/layouts/AuthenticatedLayout';

const PackagesPage: NextPage = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }} />;
  }

  return (
    // Wrap with AuthenticatedLayout if desired
    // <AuthenticatedLayout>
    <div>
      <h1>Packages</h1>
      <p>Manage your packages here.</p>
      {/* Add package management components and content */}
    </div>
    // </AuthenticatedLayout>
  );
};

export default PackagesPage; 