import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Comment from "../models/comment.model.js";
import Video from "../models/video.model.js";

// Get video comments
const getVideoComments = async (req, res, next) => {
  try {
  const { videoId } = req.params;
  const { page = 1, limit = 10, sortBy = "createdAt" } = req.query;

  const video = await Video.findById(videoId);
  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  const comments = await Comment.find({
    video: videoId,
    parentComment: null,
    isDeleted: false,
  })
    .sort({ isPinned: -1, [sortBy]: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName")
    .populate({
      path: "replies",
      match: { isDeleted: false },
      options: { limit: 3, sort: { createdAt: 1 } },
      populate: { path: "owner", select: "userName avatar" },
    });

  const total = await Comment.countDocuments({
    video: videoId,
    parentComment: null,
    isDeleted: false,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        comments,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Comments fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Add comment to video
const addComment = async (req, res, next) => {
  try {
  const { videoId } = req.params;
  const { content, parentCommentId } = req.body;

  if (!content || content.trim().length === 0) {
    throw new ApiError(400, "Comment content is required");
  }

  const video = await Video.findById(videoId);
  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  if (parentCommentId) {
    const parentComment = await Comment.findById(parentCommentId);
    if (!parentComment) {
      throw new ApiError(404, "Parent comment not found");
    }
  }

  const comment = await Comment.create({
    content,
    video: videoId,
    owner: req.user._id,
    parentComment: parentCommentId || null,
  });

  await comment.populate("owner", "userName avatar fullName");

  return res
    .status(201)
    .json(new ApiResponse(201, comment, "Comment added successfully"));
  } catch (error) {
    next(error);
  }
};

// Update comment
const updateComment = async (req, res, next) => {
  try {
  const { commentId } = req.params;
  const { content } = req.body;

  if (!content || content.trim().length === 0) {
    throw new ApiError(400, "Comment content is required");
  }

  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to update this comment");
  }

  comment.content = content;
  comment.isEdited = true;
  await comment.save();

  return res
    .status(200)
    .json(new ApiResponse(200, comment, "Comment updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Delete comment
const deleteComment = async (req, res, next) => {
  try {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this comment");
  }

  comment.isDeleted = true;
  comment.content = "[Deleted]";
  await comment.save();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Comment deleted successfully"));
  } catch (error) {
    next(error);
  }
};

// Toggle pin comment (video owner only)
const togglePinComment = async (req, res, next) => {
  try {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId).populate("video");

  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }

  if (comment.video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Only video owner can pin comments");
  }

  comment.isPinned = !comment.isPinned;
  await comment.save();

  return res
    .status(200)
    .json(
      new ApiResponse(200, comment, "Comment pin status updated successfully")
    );
  } catch (error) {
    next(error);
  }
};

// Get comment replies
const getCommentReplies = async (req, res, next) => {
  try {
  const { commentId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const parentComment = await Comment.findById(commentId);
  if (!parentComment) {
    throw new ApiError(404, "Comment not found");
  }

  const replies = await Comment.find({
    parentComment: commentId,
    isDeleted: false,
  })
    .sort({ createdAt: 1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName");

  const total = await Comment.countDocuments({
    parentComment: commentId,
    isDeleted: false,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        replies,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Replies fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

export {
  getVideoComments,
  addComment,
  updateComment,
  deleteComment,
  togglePinComment,
  getCommentReplies,
};
