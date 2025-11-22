import { Link } from 'react-router';
import { formatRelativeTime, formatDuration, formatViews } from '../../lib/utils';
import { Eye, Clock } from 'lucide-react';

export default function VideoCard({ video }) {
  return (
    <Link to={`/watch/${video._id}`} className="group">
      <div className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition">
        <div className="relative aspect-video bg-gray-200">
          {video.thumbnail ? (
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              Nessuna anteprima
            </div>
          )}
          {video.duration && (
            <div className="absolute bottom-2 right-2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded">
              {formatDuration(video.duration)}
            </div>
          )}
        </div>

        <div className="p-3">
          <div className="flex space-x-3">
            {video.owner?.avatar && (
              <Link
                to={`/channel/${video.owner.userName}`}
                className="shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={video.owner.avatar}
                  alt={video.owner.userName}
                  className="h-9 w-9 rounded-full object-cover"
                />
              </Link>
            )}

            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 line-clamp-2 group-hover:text-red-600 transition">
                {video.title}
              </h3>

              <Link
                to={`/channel/${video.owner?.userName}`}
                className="text-sm text-gray-600 hover:text-gray-900 mt-1 block"
                onClick={(e) => e.stopPropagation()}
              >
                {video.owner?.fullName || video.owner?.userName}
              </Link>

              <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                <span className="flex items-center">
                  <Eye className="h-3 w-3 mr-1" />
                  {formatViews(video.views || 0)} visualizzazioni
                </span>
                <span>•</span>
                <span className="flex items-center">
                  <Clock className="h-3 w-3 mr-1" />
                  {formatRelativeTime(video.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
