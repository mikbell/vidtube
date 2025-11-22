import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { ThumbsUp, ThumbsDown, Share2, Eye } from 'lucide-react';
import { videoAPI, likeAPI, commentAPI } from '../services/api';
import { formatRelativeTime, formatViews } from '../lib/utils';
import useAuthStore from '../store/useAuthStore';

export default function Watch() {
  const { id } = useParams();
  const { isAuthenticated } = useAuthStore();
  const [video, setVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadVideo();
      loadComments();
      if (isAuthenticated) {
        checkLikeStatus();
        updateViews();
      }
    }
  }, [id]);

  const loadVideo = async () => {
    try {
      const response = await videoAPI.getVideoById(id);
      setVideo(response.data);
    } catch (error) {
      console.error('Error loading video:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      const response = await commentAPI.getVideoComments(id);
      setComments(response.data?.comments || response.data || []);
    } catch (error) {
      console.error('Error loading comments:', error);
    }
  };

  const checkLikeStatus = async () => {
    try {
      const response = await likeAPI.checkVideoLike(id);
      setLiked(response.data.liked);
    } catch (error) {
      console.error('Error checking like status:', error);
    }
  };

  const updateViews = async () => {
    try {
      await videoAPI.updateViews(id);
    } catch (error) {
      console.error('Error updating views:', error);
    }
  };

  const handleLike = async () => {
    if (!isAuthenticated) return;
    try {
      await likeAPI.toggleVideoLike(id);
      setLiked(!liked);
      await loadVideo();
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !isAuthenticated) return;

    setCommentLoading(true);
    try {
      await commentAPI.addComment(id, { content: newComment });
      setNewComment('');
      await loadComments();
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setCommentLoading(false);
    }
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Caricamento...</div>;
  }

  if (!video) {
    return <div className="max-w-7xl mx-auto px-4 py-8">Video non trovato</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Video Player */}
          <div className="bg-black aspect-video rounded-lg mb-4">
            {video.videoFile ? (
              <video
                controls
                className="w-full h-full"
                src={video.videoFile}
              >
                Il tuo browser non supporta il tag video.
              </video>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white">
                Video non disponibile
              </div>
            )}
          </div>

          {/* Video Info */}
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-gray-900">{video.title}</h1>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Eye className="h-4 w-4" />
                <span>{formatViews(video.views || 0)} visualizzazioni</span>
                <span>•</span>
                <span>{formatRelativeTime(video.createdAt)}</span>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={handleLike}
                  disabled={!isAuthenticated}
                  className={`flex items-center space-x-1 px-4 py-2 rounded-full border ${
                    liked
                      ? 'bg-red-50 border-red-500 text-red-600'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  } disabled:opacity-50`}
                >
                  <ThumbsUp className="h-5 w-5" />
                  <span>{video.likesCount || 0}</span>
                </button>

                <button className="flex items-center space-x-1 px-4 py-2 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-50">
                  <Share2 className="h-5 w-5" />
                  <span>Condividi</span>
                </button>
              </div>
            </div>

            {/* Description */}
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-gray-700 whitespace-pre-wrap">{video.description}</p>
            </div>

            {/* Comments */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold">
                {comments.length} {comments.length === 1 ? 'Commento' : 'Commenti'}
              </h2>

              {isAuthenticated && (
                <form onSubmit={handleAddComment} className="flex space-x-3">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Aggiungi un commento..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <button
                    type="submit"
                    disabled={commentLoading || !newComment.trim()}
                    className="px-6 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 disabled:opacity-50"
                  >
                    Pubblica
                  </button>
                </form>
              )}

              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment._id} className="flex space-x-3">
                    <img
                      src={comment.owner?.avatar || '/default-avatar.png'}
                      alt={comment.owner?.userName}
                      className="h-10 w-10 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold">{comment.owner?.userName}</span>
                        <span className="text-sm text-gray-500">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-gray-700 mt-1">{comment.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar - Related Videos */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg">Video correlati</h3>
          {/* Add related videos here */}
        </div>
      </div>
    </div>
  );
}
