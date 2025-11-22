import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Tweet from "../models/tweet.model.js";
import User from "../models/user.model.js";

// Create tweet
const createTweet = async (req, res, next) => {
  try {
    const { content, images, parentTweetId } = req.body;

    if (!content || content.trim().length === 0) {
      throw new ApiError(400, "Tweet content is required");
    }

    if (content.length > 280) {
      throw new ApiError(400, "Tweet cannot exceed 280 characters");
    }

    if (parentTweetId) {
      const parentTweet = await Tweet.findById(parentTweetId);
      if (!parentTweet) {
        throw new ApiError(404, "Parent tweet not found");
      }
    }

    const tweet = await Tweet.create({
      content,
      images: images || [],
      owner: req.user._id,
      parentTweet: parentTweetId || null,
    });

    await tweet.populate("owner", "userName avatar fullName");

    return res
      .status(201)
      .json(new ApiResponse(201, tweet, "Tweet created successfully"));
  } catch (error) {
    next(error);
  }
};

// Get all tweets (timeline)
const getAllTweets = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const tweets = await Tweet.find({
      parentTweet: null,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate("owner", "userName avatar fullName")
      .populate({
        path: "replies",
        match: { isDeleted: false },
        options: { limit: 3, sort: { createdAt: -1 } },
        populate: { path: "owner", select: "userName avatar" },
      });

    const total = await Tweet.countDocuments({
      parentTweet: null,
      isDeleted: false,
    });

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          tweets,
          pagination: {
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            pages: Math.ceil(total / parseInt(limit)),
          },
        },
        "Tweets fetched successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Get user tweets
const getUserTweets = async (req, res, next) => {
  try {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const tweets = await Tweet.getUserTimeline(userId, {
    page: parseInt(page),
    limit: parseInt(limit),
  });

  const total = await Tweet.countDocuments({
    owner: userId,
    parentTweet: null,
    isDeleted: false,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        tweets,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "User tweets fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Get tweet by ID
const getTweetById = async (req, res, next) => {
  try {
  const { tweetId } = req.params;

  const tweet = await Tweet.findById(tweetId)
    .populate("owner", "userName avatar fullName")
    .populate({
      path: "replies",
      match: { isDeleted: false },
      options: { sort: { createdAt: -1 } },
      populate: { path: "owner", select: "userName avatar" },
    });

  if (!tweet || tweet.isDeleted) {
    throw new ApiError(404, "Tweet not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, tweet, "Tweet fetched successfully"));
  } catch (error) {
    next(error);
  }
};

// Update tweet
const updateTweet = async (req, res, next) => {
  try {
  const { tweetId } = req.params;
  const { content, images } = req.body;

  const tweet = await Tweet.findById(tweetId);

  if (!tweet || tweet.isDeleted) {
    throw new ApiError(404, "Tweet not found");
  }

  if (tweet.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to update this tweet");
  }

  if (content) {
    if (content.trim().length === 0) {
      throw new ApiError(400, "Tweet content cannot be empty");
    }
    if (content.length > 280) {
      throw new ApiError(400, "Tweet cannot exceed 280 characters");
    }
    tweet.content = content;
  }

  if (images !== undefined) {
    tweet.images = images;
  }

  await tweet.save();

  return res
    .status(200)
    .json(new ApiResponse(200, tweet, "Tweet updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Delete tweet
const deleteTweet = async (req, res, next) => {
  try {
  const { tweetId } = req.params;

  const tweet = await Tweet.findById(tweetId);

  if (!tweet || tweet.isDeleted) {
    throw new ApiError(404, "Tweet not found");
  }

  if (tweet.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this tweet");
  }

  tweet.isDeleted = true;
  tweet.content = "[Deleted]";
  await tweet.save();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Tweet deleted successfully"));
  } catch (error) {
    next(error);
  }
};

// Retweet
const retweet = async (req, res, next) => {
  try {
  const { tweetId } = req.params;

  const originalTweet = await Tweet.findById(tweetId);
  if (!originalTweet || originalTweet.isDeleted) {
    throw new ApiError(404, "Tweet not found");
  }

  const existingRetweet = await Tweet.findOne({
    owner: req.user._id,
    isRetweet: true,
    originalTweet: tweetId,
  });

  if (existingRetweet) {
    await existingRetweet.deleteOne();
    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Retweet removed successfully"));
  }

  const retweet = await Tweet.create({
    content: originalTweet.content,
    owner: req.user._id,
    isRetweet: true,
    originalTweet: tweetId,
    images: originalTweet.images,
  });

  await retweet.populate("owner", "userName avatar fullName");
  await retweet.populate("originalTweet");

  return res
    .status(201)
    .json(new ApiResponse(201, retweet, "Retweeted successfully"));
  } catch (error) {
    next(error);
  }
};

// Get tweet replies
const getTweetReplies = async (req, res, next) => {
  try {
  const { tweetId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const tweet = await Tweet.findById(tweetId);
  if (!tweet || tweet.isDeleted) {
    throw new ApiError(404, "Tweet not found");
  }

  const replies = await Tweet.find({
    parentTweet: tweetId,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName");

  const total = await Tweet.countDocuments({
    parentTweet: tweetId,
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
      "Tweet replies fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Get trending hashtags
const getTrendingHashtags = async (req, res, next) => {
  try {
  const { limit = 10 } = req.query;

  const hashtags = await Tweet.getTrendingHashtags(parseInt(limit));

  return res
    .status(200)
    .json(
      new ApiResponse(200, hashtags, "Trending hashtags fetched successfully")
    );
  } catch (error) {
    next(error);
  }
};

// Get tweets by hashtag
const getTweetsByHashtag = async (req, res, next) => {
  try {
  const { hashtag } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const tweets = await Tweet.find({
    hashtags: hashtag.toLowerCase(),
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName");

  const total = await Tweet.countDocuments({
    hashtags: hashtag.toLowerCase(),
    isDeleted: false,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        tweets,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Tweets fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

export {
  createTweet,
  getAllTweets,
  getUserTweets,
  getTweetById,
  updateTweet,
  deleteTweet,
  retweet,
  getTweetReplies,
  getTrendingHashtags,
  getTweetsByHashtag,
};
