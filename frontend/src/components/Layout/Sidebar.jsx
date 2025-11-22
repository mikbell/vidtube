import { Link, useLocation } from 'react-router';
import { Home, TrendingUp, Video, ThumbsUp, Clock, List, Twitter } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';

export default function Sidebar() {
  const location = useLocation();
  const { isAuthenticated } = useAuthStore();

  const isActive = (path) => location.pathname === path;

  const menuItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: TrendingUp, label: 'Tendenze', path: '/trending' },
    { icon: Twitter, label: 'Community', path: '/tweets' },
  ];

  const authenticatedItems = [
    { icon: Video, label: 'I tuoi video', path: '/my-videos' },
    { icon: ThumbsUp, label: 'Video piaciuti', path: '/liked-videos' },
    { icon: Clock, label: 'Cronologia', path: '/history' },
    { icon: List, label: 'Playlist', path: '/playlists' },
  ];

  return (
    <aside className="hidden lg:block w-64 bg-white border-r border-gray-200 min-h-screen">
      <div className="p-4 space-y-2">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
              isActive(item.path)
                ? 'bg-red-50 text-red-600'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <item.icon className="h-5 w-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}

        {isAuthenticated && (
          <>
            <hr className="my-4" />
            <div className="pt-2">
              {authenticatedItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                    isActive(item.path)
                      ? 'bg-red-50 text-red-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
