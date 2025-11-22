import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Like from "../models/like.model.js";
import Video from "../models/video.model.js";
import Comment from "../models/comment.model.js";
import Tweet from "../models/tweet.model.js";

// Toggle like on video
const toggleVideoLike = async (req, res, next) => {
  try {
  const { videoId } = req.params;

  const video = await Video.findById(videoId);
  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  const result = await Like.toggleLike(req.user._id, videoId, "video");

  return res
    .status(200)
    .json(new ApiResponse(200, result, result.message));
  } catch (error) {
    next(error);
  }
};

// Toggle like on comment
const toggleCommentLike = async (req, res, next) => {
  try {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  const result = await Like.toggleLike(req.user._id, commentId, "comment");

  return res
    .status(200)
    .json(new ApiResponse(200, result, result.message));
  } catch (error) {
    next(error);
  }
};

// Toggle like on tweet
const toggleTweetLike = async (req, res, next) => {
  try {
  const { tweetId } = req.params;

  const tweet = await Tweet.findById(tweetId);
  if (!tweet) {
    throw new ApiError(404, "Tweet not found");
  }

  const result = await Like.toggleLike(req.user._id, tweetId, "tweet");

  return res
    .status(200)
    .json(new ApiResponse(200, result, result.message));
  } catch (error) {
    next(error);
  }
};

// Get all liked videos by user
const getLikedVideos = async (req, res, next) => {
  try {
  const { page = 1, limit = 10 } = req.query;

  const likes = await Like.find({
    likedBy: req.user._id,
    video: { $exists: true },
  })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate({
      path: "video",
      populate: { path: "owner", select: "userName avatar fullName" },
    });

  const total = await Like.countDocuments({
    likedBy: req.user._id,
    video: { $exists: true },
  });

  const videos = likes.map((like) => like.video).filter((video) => video);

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
      "Liked videos fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Check if user has liked a video
const checkVideoLike = async (req, res, next) => {
  try {
  const { videoId } = req.params;

  const like = await Like.findOne({
    likedBy: req.user._id,
    video: videoId,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        liked: !!like,
        likeType: like?.likeType || null,
      },
      "Like status fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Check if user has liked a comment
const checkCommentLike = async (req, res, next) => {
  try {
  const { commentId } = req.params;

  const like = await Like.findOne({
    likedBy: req.user._id,
    comment: commentId,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        liked: !!like,
        likeType: like?.likeType || null,
      },
      "Like status fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Check if user has liked a tweet
const checkTweetLike = async (req, res, next) => {
  try {
  const { tweetId } = req.params;

  const like = await Like.findOne({
    likedBy: req.user._id,
    tweet: tweetId,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        liked: !!like,
        likeType: like?.likeType || null,
      },
      "Like status fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

export {
  toggleVideoLike,
  toggleCommentLike,
  toggleTweetLike,
  getLikedVideos,
  checkVideoLike,
  checkCommentLike,
  checkTweetLike,
};
