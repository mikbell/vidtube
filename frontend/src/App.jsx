import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/useAuthStore';

// Layout
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Watch from './pages/Watch';
import Upload from './pages/Upload';
import MyVideos from './pages/MyVideos';

function App() {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Layout Routes */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/watch/:id" element={<Watch />} />

          {/* Protected Routes */}
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <div className="max-w-7xl mx-auto px-4 py-8">Profile page - Coming soon</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-videos"
            element={
              <ProtectedRoute>
                <MyVideos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/liked-videos"
            element={
              <ProtectedRoute>
                <div className="max-w-7xl mx-auto px-4 py-8">Liked videos page - Coming soon</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <div className="max-w-7xl mx-auto px-4 py-8">History page - Coming soon</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/playlists"
            element={
              <ProtectedRoute>
                <div className="max-w-7xl mx-auto px-4 py-8">Playlists page - Coming soon</div>
              </ProtectedRoute>
            }
          />
          <Route path="/channel/:username" element={<div className="max-w-7xl mx-auto px-4 py-8">Channel page - Coming soon</div>} />
          <Route path="/trending" element={<div className="max-w-7xl mx-auto px-4 py-8">Trending page - Coming soon</div>} />
          <Route path="/tweets" element={<div className="max-w-7xl mx-auto px-4 py-8">Tweets page - Coming soon</div>} />
          <Route path="/search" element={<div className="max-w-7xl mx-auto px-4 py-8">Search page - Coming soon</div>} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
