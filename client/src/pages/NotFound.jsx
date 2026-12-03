import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';

export default function NotFound() {
  return <div className="min-h-screen flex flex-col">
    <PublicHeader />
    <div className="flex-1 flex items-center justify-center p-4">
      <div className="panel max-w-md w-full p-6 sm:p-8 text-center">
        <div className="inline-flex p-3 bg-blue-50 text-blue-700 rounded-2xl"><Compass size={28} /></div>
        <h1 className="text-2xl font-bold mt-4">Page not found</h1>
        <p className="muted text-sm mt-2">The link you followed does not exist or has been moved.</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <Link to="/register" className="btn btn-primary flex-1">Register a visit</Link>
          <Link to="/login" className="btn btn-secondary flex-1">Staff sign in</Link>
        </div>
      </div>
    </div>
  </div>;
}
