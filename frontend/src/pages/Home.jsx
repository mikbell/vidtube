import { useState, useEffect } from 'react';
import { videoAPI } from '../services/api';
import VideoGrid from '../components/Video/VideoGrid';

export default function Home() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    try {
      setLoading(true);
      const response = await videoAPI.getAllVideos({ page: 1, limit: 20 });
      setVideos(response.data.videos || response.data);
      setError(null);
    } catch (err) {
      setError('Errore nel caricamento dei video');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Video Recenti</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <VideoGrid videos={videos} loading={loading} />
    </div>
  );
}
