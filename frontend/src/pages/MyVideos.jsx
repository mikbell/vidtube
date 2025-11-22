import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Video, Edit, Trash2, Eye, EyeOff, Plus, AlertCircle } from 'lucide-react';
import { videoAPI } from '../services/api';
import useAuthStore from '../store/useAuthStore';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';

export default function MyVideos() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1,
  });

  useEffect(() => {
    if (user?._id) {
      fetchVideos();
    }
  }, [user, pagination.page]);

  const fetchVideos = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await videoAPI.getUserVideos(user._id, {
        page: pagination.page,
        limit: pagination.limit,
      });
      setVideos(response.data.videos);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Errore nel caricamento dei video');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (videoId) => {
    if (!window.confirm('Sei sicuro di voler eliminare questo video?')) {
      return;
    }

    try {
      setDeletingId(videoId);
      await videoAPI.deleteVideo(videoId);
      setVideos(videos.filter((v) => v._id !== videoId));
    } catch (err) {
      alert(err.response?.data?.message || 'Errore durante l\'eliminazione del video');
    } finally {
      setDeletingId(null);
    }
  };

  const handleTogglePublish = async (videoId, currentStatus) => {
    try {
      setTogglingId(videoId);
      await videoAPI.togglePublishStatus(videoId);
      setVideos(
        videos.map((v) =>
          v._id === videoId ? { ...v, isPublished: !currentStatus } : v
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Errore durante il cambio di stato');
    } finally {
      setTogglingId(null);
    }
  };

  const formatDate = (date) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true, locale: it });
  };

  const formatViews = (views) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    }
    if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views;
  };

  if (loading && videos.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">I miei video</h1>
          <p className="text-gray-600 mt-1">
            {pagination.total} {pagination.total === 1 ? 'video' : 'video'}
          </p>
        </div>
        <Link
          to="/upload"
          className="flex items-center px-4 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition"
        >
          <Plus className="h-5 w-5 mr-2" />
          Carica Video
        </Link>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center">
          <AlertCircle className="h-5 w-5 mr-2 shrink-0" />
          {error}
        </div>
      )}

      {videos.length === 0 && !loading ? (
        <div className="text-center py-16">
          <Video className="h-16 w-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Nessun video caricato
          </h2>
          <p className="text-gray-600 mb-6">
            Inizia a condividere i tuoi contenuti con il mondo!
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center px-6 py-3 bg-red-600 text-white rounded-full hover:bg-red-700 transition"
          >
            <Plus className="h-5 w-5 mr-2" />
            Carica il tuo primo video
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {videos.map((video) => (
              <div
                key={video._id}
                className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition"
              >
                <div className="flex gap-4">
                  {/* Thumbnail */}
                  <Link
                    to={`/watch/${video._id}`}
                    className="shrink-0"
                  >
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="w-48 h-27 object-cover rounded-lg"
                    />
                  </Link>

                  {/* Video Info */}
                  <div className="flex-1 min-w-0">
                    <Link to={`/watch/${video._id}`}>
                      <h3 className="text-lg font-semibold text-gray-900 hover:text-red-600 line-clamp-2">
                        {video.title}
                      </h3>
                    </Link>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                      {video.description}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                      <span>{formatViews(video.views)} visualizzazioni</span>
                      <span>•</span>
                      <span>{formatDate(video.createdAt)}</span>
                      <span>•</span>
                      <span className="flex items-center">
                        {video.isPublished ? (
                          <>
                            <Eye className="h-4 w-4 mr-1 text-green-600" />
                            <span className="text-green-600">Pubblicato</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-4 w-4 mr-1 text-gray-600" />
                            <span className="text-gray-600">Non pubblicato</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 shrink-0">
                    <button
                      onClick={() => handleTogglePublish(video._id, video.isPublished)}
                      disabled={togglingId === video._id}
                      className="flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition disabled:opacity-50"
                    >
                      {togglingId === video._id ? (
                        <div className="h-4 w-4 border-2 border-gray-600 border-t-transparent rounded-full animate-spin mr-2" />
                      ) : video.isPublished ? (
                        <EyeOff className="h-4 w-4 mr-2" />
                      ) : (
                        <Eye className="h-4 w-4 mr-2" />
                      )}
                      {video.isPublished ? 'Nascondi' : 'Pubblica'}
                    </button>

                    <button
                      onClick={() => navigate(`/edit/${video._id}`)}
                      className="flex items-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition"
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Modifica
                    </button>

                    <button
                      onClick={() => handleDelete(video._id)}
                      disabled={deletingId === video._id}
                      className="flex items-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition disabled:opacity-50"
                    >
                      {deletingId === video._id ? (
                        <div className="h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin mr-2" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-2" />
                      )}
                      Elimina
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                disabled={pagination.page === 1}
                className="px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Precedente
              </button>
              <span className="px-4 py-2">
                Pagina {pagination.page} di {pagination.pages}
              </span>
              <button
                onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                disabled={pagination.page === pagination.pages}
                className="px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Successiva
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
