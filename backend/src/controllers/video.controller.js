import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Video from "../models/video.model.js";
import {
  uploadVideoToCloudinary,
  uploadThumbnailToCloudinary,
  deleteFromCloudinary,
} from "../utils/cloudinary.js";

// Get all videos with pagination and filters
const getAllVideos = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      query,
      sortBy = "createdAt",
      sortType = "desc",
      userId,
      category,
    } = req.query;

    const filter = { isPublished: true };

    if (query) {
      filter.$text = { $search: query };
    }

    if (userId) {
      filter.owner = userId;
    }

    if (category && category !== "Other") {
      filter.category = category;
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortType === "asc" ? 1 : -1;

    const videos = await Video.find(filter)
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate("owner", "userName avatar fullName");

    const total = await Video.countDocuments(filter);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          videos,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / parseInt(limit)),
          },
        },
        "Videos fetched successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Upload a new video
const publishVideo = async (req, res, next) => {
  try {
    const { title, description, category, tags } = req.body;

    // Check if files are uploaded
    if (!req.files?.videoFile || !req.files?.thumbnail) {
      throw new ApiError(400, "Video file and thumbnail are required");
    }

    if (!title || !description) {
      throw new ApiError(400, "Title and description are required");
    }

    // Get local file paths
    const videoLocalPath = req.files.videoFile[0].path;
    const thumbnailLocalPath = req.files.thumbnail[0].path;

    // Upload video to Cloudinary
    const videoUpload = await uploadVideoToCloudinary(videoLocalPath);
    if (!videoUpload) {
      throw new ApiError(500, "Failed to upload video to cloud storage");
    }

    // Upload thumbnail to Cloudinary
    const thumbnailUpload = await uploadThumbnailToCloudinary(thumbnailLocalPath);
    if (!thumbnailUpload) {
      // Delete video from Cloudinary if thumbnail upload fails
      await deleteFromCloudinary(videoUpload.public_id, "video");
      throw new ApiError(500, "Failed to upload thumbnail to cloud storage");
    }

    // Create video document
    const video = await Video.create({
      videoFile: videoUpload.secure_url,
      thumbnail: thumbnailUpload.secure_url,
      title,
      description,
      duration: videoUpload.duration || 0,
      category: category || "Other",
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(",")) : [],
      cloudinaryVideoId: videoUpload.public_id,
      cloudinaryThumbnailId: thumbnailUpload.public_id,
      owner: req.user._id,
    });

    return res
      .status(201)
      .json(new ApiResponse(201, video, "Video uploaded successfully"));
  } catch (error) {
    next(error);
  }
};

// Get video by ID
const getVideoById = async (req, res, next) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId)
      .populate("owner", "userName avatar fullName subscribersCount")
      .populate({
        path: "comments",
        options: { limit: 5, sort: { createdAt: -1 } },
        populate: { path: "owner", select: "userName avatar" },
      });

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    // Increment views
    await Video.incrementViews(videoId);

    return res
      .status(200)
      .json(new ApiResponse(200, video, "Video fetched successfully"));
  } catch (error) {
    next(error);
  }
};

// Update video details
const updateVideo = async (req, res, next) => {
  try {
    const { videoId } = req.params;
    const { title, description, thumbnail, category, tags, quality } = req.body;

    const video = await Video.findById(videoId);

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "You are not authorized to update this video");
    }

    if (title) video.title = title;
    if (description) video.description = description;
    if (thumbnail) video.thumbnail = thumbnail;
    if (category) video.category = category;
    if (tags) video.tags = Array.isArray(tags) ? tags : tags.split(",");
    if (quality) video.quality = quality;

    await video.save();

    return res
      .status(200)
      .json(new ApiResponse(200, video, "Video updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Delete video
const deleteVideo = async (req, res, next) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "You are not authorized to delete this video");
    }

    // Delete video and thumbnail from Cloudinary
    if (video.cloudinaryVideoId) {
      await deleteFromCloudinary(video.cloudinaryVideoId, "video");
    }
    if (video.cloudinaryThumbnailId) {
      await deleteFromCloudinary(video.cloudinaryThumbnailId, "image");
    }

    await video.deleteOne();

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Video deleted successfully"));
  } catch (error) {
    next(error);
  }
};

// Toggle publish status
const togglePublishStatus = async (req, res, next) => {
  try {
    const { videoId } = req.params;

    const video = await Video.findById(videoId);

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    if (video.owner.toString() !== req.user._id.toString()) {
      throw new ApiError(
        403,
        "You are not authorized to change publish status of this video"
      );
    }

    video.isPublished = !video.isPublished;
    await video.save();

    return res
      .status(200)
      .json(
        new ApiResponse(200, video, "Video publish status updated successfully")
      );
  } catch (error) {
    next(error);
  }
};

// Get trending videos
const getTrendingVideos = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const videos = await Video.getTrending(parseInt(limit));

    return res
      .status(200)
      .json(
        new ApiResponse(200, videos, "Trending videos fetched successfully")
      );
  } catch (error) {
    next(error);
  }
};

// Get user videos
const getUserVideos = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const videos = await Video.find({ owner: userId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate("owner", "userName avatar fullName");

    const total = await Video.countDocuments({ owner: userId });

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          videos,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / parseInt(limit)),
          },
        },
        "User videos fetched successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

export {
  getAllVideos,
  publishVideo,
  getVideoById,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
  getTrendingVideos,
  getUserVideos,
};
