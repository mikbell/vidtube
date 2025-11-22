import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { User, Video as VideoIcon, Bell, BellOff, AlertCircle } from 'lucide-react';
import { authAPI, videoAPI, subscriptionAPI } from '../services/api';
import useAuthStore from '../store/useAuthStore';
import VideoGrid from '../components/Video/VideoGrid';

export default function Channel() {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const [channel, setChannel] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    fetchChannelData();
  }, [username]);

  useEffect(() => {
    if (isAuthenticated && channel) {
      checkSubscription();
    }
  }, [isAuthenticated, channel]);

  const fetchChannelData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch channel info
      const channelResponse = await authAPI.getUserChannel(username);
      setChannel(channelResponse.data);

      // Fetch channel videos
      const videosResponse = await videoAPI.getUserVideos(channelResponse.data._id, {
        page: 1,
        limit: 20,
      });
      setVideos(videosResponse.data.videos);
    } catch (err) {
      setError(err.response?.data?.message || 'Canale non trovato');
    } finally {
      setLoading(false);
    }
  };

  const checkSubscription = async () => {
    try {
      const response = await subscriptionAPI.checkSubscription(channel._id);
      setIsSubscribed(response.data.isSubscribed);
    } catch (err) {
      console.error('Error checking subscription:', err);
    }
  };

  const handleSubscribe = async () => {
    if (!isAuthenticated) {
      alert('Devi effettuare il login per iscriverti');
      return;
    }

    try {
      setSubscribing(true);
      await subscriptionAPI.toggleSubscription(channel._id);
      setIsSubscribed(!isSubscribed);

      // Update subscriber count
      setChannel({
        ...channel,
        subscribersCount: isSubscribed
          ? channel.subscribersCount - 1
          : channel.subscribersCount + 1
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Errore durante l\'iscrizione');
    } finally {
      setSubscribing(false);
    }
  };

  const formatSubscribers = (count) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center">
          <AlertCircle className="h-5 w-5 mr-2 shrink-0" />
          {error}
        </div>
      </div>
    );
  }

  if (!channel) return null;

  const isOwnChannel = currentUser?._id === channel._id;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Cover Image */}
      <div className="w-full h-48 bg-gradient-to-r from-red-500 to-pink-500">
        {channel.coverImage && (
          <img
            src={channel.coverImage}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Channel Info */}
      <div className="max-w-7xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-md -mt-16 relative z-10 p-6">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="shrink-0">
              {channel.avatar ? (
                <img
                  src={channel.avatar}
                  alt={channel.fullName}
                  className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-red-600 flex items-center justify-center border-4 border-white shadow-lg">
                  <User className="h-16 w-16 text-white" />
                </div>
              )}
            </div>

            {/* Channel Details */}
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold text-gray-900">{channel.fullName}</h1>
              <p className="text-gray-600 mt-1">@{channel.userName}</p>

              <div className="flex items-center gap-6 mt-3 text-sm text-gray-600">
                <span className="flex items-center">
                  <Bell className="h-4 w-4 mr-1" />
                  {formatSubscribers(channel.subscribersCount || 0)} iscritti
                </span>
                <span className="flex items-center">
                  <VideoIcon className="h-4 w-4 mr-1" />
                  {videos.length} video
                </span>
              </div>

              {channel.email && (
                <p className="mt-3 text-gray-700">{channel.email}</p>
              )}
            </div>

            {/* Subscribe Button */}
            {!isOwnChannel && (
              <button
                onClick={handleSubscribe}
                disabled={subscribing}
                className={`px-6 py-2 rounded-full font-medium transition disabled:opacity-50 ${
                  isSubscribed
                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {subscribing ? (
                  <div className="flex items-center">
                    <div className="h-5 w-5 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    Caricamento...
                  </div>
                ) : isSubscribed ? (
                  <div className="flex items-center">
                    <BellOff className="h-5 w-5 mr-2" />
                    Iscritto
                  </div>
                ) : (
                  <div className="flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Iscriviti
                  </div>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Videos Section */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Video</h2>
          {videos.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg shadow-md">
              <VideoIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600">Questo canale non ha ancora caricato video</p>
            </div>
          ) : (
            <VideoGrid videos={videos} />
          )}
        </div>
      </div>
    </div>
  );
}
