import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Playlist from "../models/playlist.model.js";
import Video from "../models/video.model.js";

// Create playlist
const createPlaylist = async (req, res, next) => {
  try {
  const { name, description, privacy } = req.body;

  if (!name || name.trim().length === 0) {
    throw new ApiError(400, "Playlist name is required");
  }

  const playlist = await Playlist.create({
    name,
    description: description || "",
    privacy: privacy || "public",
    owner: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, playlist, "Playlist created successfully"));
  } catch (error) {
    next(error);
  }
};

// Get user playlists
const getUserPlaylists = async (req, res, next) => {
  try {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const includePrivate = userId === req.user?._id.toString();

  const playlists = await Playlist.getUserPlaylists(userId, includePrivate);

  return res
    .status(200)
    .json(
      new ApiResponse(200, playlists, "User playlists fetched successfully")
    );
  } catch (error) {
    next(error);
  }
};

// Get playlist by ID
const getPlaylistById = async (req, res, next) => {
  try {
  const { playlistId } = req.params;

  const playlist = await Playlist.findById(playlistId)
    .populate("owner", "userName avatar fullName")
    .populate({
      path: "videos.video",
      populate: { path: "owner", select: "userName avatar" },
    });

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (
    playlist.privacy === "private" &&
    playlist.owner._id.toString() !== req.user?._id.toString()
  ) {
    throw new ApiError(403, "This playlist is private");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, playlist, "Playlist fetched successfully"));
  } catch (error) {
    next(error);
  }
};

// Update playlist
const updatePlaylist = async (req, res, next) => {
  try {
  const { playlistId } = req.params;
  const { name, description, privacy, thumbnail } = req.body;

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to update this playlist");
  }

  if (name) playlist.name = name;
  if (description !== undefined) playlist.description = description;
  if (privacy) playlist.privacy = privacy;
  if (thumbnail) playlist.thumbnail = thumbnail;

  await playlist.save();

  return res
    .status(200)
    .json(new ApiResponse(200, playlist, "Playlist updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Delete playlist
const deletePlaylist = async (req, res, next) => {
  try {
  const { playlistId } = req.params;

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this playlist");
  }

  await playlist.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Playlist deleted successfully"));
  } catch (error) {
    next(error);
  }
};

// Add video to playlist
const addVideoToPlaylist = async (req, res, next) => {
  try {
  const { playlistId, videoId } = req.params;

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to modify this playlist"
    );
  }

  const video = await Video.findById(videoId);
  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  const updatedPlaylist = await Playlist.addVideo(playlistId, videoId);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedPlaylist,
        "Video added to playlist successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Remove video from playlist
const removeVideoFromPlaylist = async (req, res, next) => {
  try {
  const { playlistId, videoId } = req.params;

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to modify this playlist"
    );
  }

  const updatedPlaylist = await Playlist.removeVideo(playlistId, videoId);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedPlaylist,
        "Video removed from playlist successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Reorder videos in playlist
const reorderPlaylistVideos = async (req, res, next) => {
  try {
  const { playlistId } = req.params;
  const { videoIds } = req.body;

  if (!Array.isArray(videoIds) || videoIds.length === 0) {
    throw new ApiError(400, "Video IDs array is required");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to modify this playlist"
    );
  }

  const updatedPlaylist = await Playlist.reorderVideos(playlistId, videoIds);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedPlaylist,
        "Playlist videos reordered successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Get all public playlists
const getAllPlaylists = async (req, res, next) => {
  try {
  const { page = 1, limit = 20, sortBy = "createdAt" } = req.query;

  const playlists = await Playlist.find({ privacy: "public" })
    .sort({ [sortBy]: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName");

  const total = await Playlist.countDocuments({ privacy: "public" });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        playlists,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Playlists fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

export {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  reorderPlaylistVideos,
  getAllPlaylists,
};
