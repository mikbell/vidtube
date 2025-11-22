import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Upload as UploadIcon, Video, X, AlertCircle } from 'lucide-react';
import { videoAPI } from '../services/api';

export default function Upload() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    videoFile: null,
    thumbnailFile: null,
  });
  const [videoPreviews, setVideoPreviews] = useState({
    video: null,
    thumbnail: null,
  });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (type === 'video' && !file.type.startsWith('video/')) {
      setError('Seleziona un file video valido');
      return;
    }
    if (type === 'thumbnail' && !file.type.startsWith('image/')) {
      setError('Seleziona un\'immagine valida');
      return;
    }

    // Validate file size (max 500MB for video, 5MB for thumbnail)
    const maxSize = type === 'video' ? 500 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(`Il file è troppo grande. Massimo ${type === 'video' ? '500MB' : '5MB'}`);
      return;
    }

    setError('');
    setFormData({ ...formData, [`${type}File`]: file });

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setVideoPreviews({ ...videoPreviews, [type]: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const removeFile = (type) => {
    setFormData({ ...formData, [`${type}File`]: null });
    setVideoPreviews({ ...videoPreviews, [type]: null });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.videoFile) {
      setError('Seleziona un file video');
      return;
    }

    if (!formData.thumbnailFile) {
      setError('Seleziona una miniatura');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      const uploadData = new FormData();
      uploadData.append('title', formData.title);
      uploadData.append('description', formData.description);
      uploadData.append('videoFile', formData.videoFile);
      uploadData.append('thumbnail', formData.thumbnailFile);

      // Upload with progress tracking
      await videoAPI.uploadVideo(uploadData, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        },
      });

      navigate('/my-videos');
    } catch (err) {
      setError(err.response?.data?.message || 'Errore durante il caricamento del video');
      setUploadProgress(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Carica un video</h1>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center">
            <AlertCircle className="h-5 w-5 mr-2 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Video Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              File Video *
            </label>
            {!formData.videoFile ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-red-500 transition">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => handleFileChange(e, 'video')}
                  className="hidden"
                  id="video-upload"
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <UploadIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-2">
                    Clicca per selezionare o trascina qui il video
                  </p>
                  <p className="text-sm text-gray-500">
                    MP4, AVI, MOV fino a 500MB
                  </p>
                </label>
              </div>
            ) : (
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Video className="h-8 w-8 text-red-600" />
                    <div>
                      <p className="font-medium text-gray-900">{formData.videoFile.name}</p>
                      <p className="text-sm text-gray-500">
                        {(formData.videoFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile('video')}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {videoPreviews.video && (
                  <video
                    src={videoPreviews.video}
                    controls
                    className="mt-4 w-full rounded-lg max-h-64"
                  />
                )}
              </div>
            )}
          </div>

          {/* Thumbnail Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Miniatura *
            </label>
            {!formData.thumbnailFile ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-red-500 transition">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, 'thumbnail')}
                  className="hidden"
                  id="thumbnail-upload"
                />
                <label htmlFor="thumbnail-upload" className="cursor-pointer">
                  <UploadIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-2">
                    Clicca per selezionare o trascina qui la miniatura
                  </p>
                  <p className="text-sm text-gray-500">
                    JPG, PNG fino a 5MB
                  </p>
                </label>
              </div>
            ) : (
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <p className="font-medium text-gray-900">{formData.thumbnailFile.name}</p>
                  <button
                    type="button"
                    onClick={() => removeFile('thumbnail')}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {videoPreviews.thumbnail && (
                  <img
                    src={videoPreviews.thumbnail}
                    alt="Preview"
                    className="w-full rounded-lg max-h-64 object-cover"
                  />
                )}
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Titolo *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              maxLength={100}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              placeholder="Inserisci un titolo accattivante"
            />
            <p className="mt-1 text-sm text-gray-500">
              {formData.title.length}/100 caratteri
            </p>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Descrizione *
            </label>
            <textarea
              id="description"
              name="description"
              required
              value={formData.description}
              onChange={handleChange}
              rows={6}
              maxLength={5000}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              placeholder="Descrivi il tuo video..."
            />
            <p className="mt-1 text-sm text-gray-500">
              {formData.description.length}/5000 caratteri
            </p>
          </div>

          {/* Upload Progress */}
          {loading && (
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Upload in corso...</span>
                <span className="text-sm font-medium text-gray-700">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-red-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              disabled={loading}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={loading || !formData.videoFile || !formData.thumbnailFile}
              className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 flex items-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Caricamento...
                </>
              ) : (
                <>
                  <UploadIcon className="h-5 w-5 mr-2" />
                  Carica Video
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
