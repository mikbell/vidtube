import api from '../lib/axios';

// Auth
export const authAPI = {
  register: (data) => api.post('/user/register', data),
  login: (data) => api.post('/user/login', data),
  logout: () => api.post('/user/logout'),
  getCurrentUser: () => api.get('/user/current-user'),
  refreshToken: () => api.post('/user/refresh-token'),
  changePassword: (data) => api.post('/user/change-password', data),
  updateProfile: (data) => api.patch('/user/update-account', data),
  updateAvatar: (data) => api.patch('/user/avatar', data),
  updateCover: (data) => api.patch('/user/cover-image', data),
  getUserChannel: (username) => api.get(`/user/channel/${username}`),
};

// Videos
export const videoAPI = {
  getAllVideos: (params) => api.get('/video', { params }),
  getVideoById: (id) => api.get(`/video/${id}`),
  getUserVideos: (userId, params) => api.get(`/video/user/${userId}`, { params }),
  uploadVideo: (data, config) => api.post('/video', data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    ...config,
  }),
  updateVideo: (id, data) => api.patch(`/video/${id}`, data),
  deleteVideo: (id) => api.delete(`/video/${id}`),
  togglePublishStatus: (id) => api.patch(`/video/${id}/toggle-publish`),
  updateViews: (id) => api.patch(`/video/views/${id}`),
};

// Comments
export const commentAPI = {
  getVideoComments: (videoId, params) => api.get(`/comment/${videoId}`, { params }),
  addComment: (videoId, data) => api.post(`/comment/${videoId}`, data),
  updateComment: (commentId, data) => api.patch(`/comment/c/${commentId}`, data),
  deleteComment: (commentId) => api.delete(`/comment/c/${commentId}`),
};

// Likes
export const likeAPI = {
  toggleVideoLike: (videoId) => api.post(`/like/toggle/v/${videoId}`),
  toggleCommentLike: (commentId) => api.post(`/like/toggle/c/${commentId}`),
  toggleTweetLike: (tweetId) => api.post(`/like/toggle/t/${tweetId}`),
  getLikedVideos: (params) => api.get('/like/videos', { params }),
  checkVideoLike: (videoId) => api.get(`/like/video/${videoId}`),
};

// Playlists
export const playlistAPI = {
  createPlaylist: (data) => api.post('/playlist', data),
  getUserPlaylists: (userId, params) => api.get(`/playlist/user/${userId}`, { params }),
  getPlaylistById: (id) => api.get(`/playlist/${id}`),
  updatePlaylist: (id, data) => api.patch(`/playlist/${id}`, data),
  deletePlaylist: (id) => api.delete(`/playlist/${id}`),
  addVideoToPlaylist: (playlistId, videoId) => api.patch(`/playlist/add/${videoId}/${playlistId}`),
  removeVideoFromPlaylist: (playlistId, videoId) => api.patch(`/playlist/remove/${videoId}/${playlistId}`),
};

// Subscriptions
export const subscriptionAPI = {
  toggleSubscription: (channelId) => api.post(`/subscription/c/${channelId}`),
  getUserChannelSubscribers: (channelId, params) => api.get(`/subscription/c/${channelId}`, { params }),
  getSubscribedChannels: (subscriberId, params) => api.get(`/subscription/u/${subscriberId}`, { params }),
  checkSubscription: (channelId) => api.get(`/subscription/check/${channelId}`),
};

// Tweets
export const tweetAPI = {
  getAllTweets: (params) => api.get('/tweet', { params }),
  getUserTweets: (userId, params) => api.get(`/tweet/user/${userId}`, { params }),
  getTweetById: (id) => api.get(`/tweet/${id}`),
  createTweet: (data) => api.post('/tweet', data),
  updateTweet: (id, data) => api.patch(`/tweet/${id}`, data),
  deleteTweet: (id) => api.delete(`/tweet/${id}`),
  retweet: (id) => api.post(`/tweet/retweet/${id}`),
  getTweetReplies: (id, params) => api.get(`/tweet/${id}/replies`, { params }),
  getTrendingHashtags: (params) => api.get('/tweet/trending/hashtags', { params }),
  getTweetsByHashtag: (hashtag, params) => api.get(`/tweet/hashtag/${hashtag}`, { params }),
};

// Watch History
export const historyAPI = {
  getWatchHistory: (params) => api.get('/user/history', { params }),
  addToWatchHistory: (videoId) => api.post(`/user/history/${videoId}`),
  clearWatchHistory: () => api.delete('/user/clear-history'),
};
