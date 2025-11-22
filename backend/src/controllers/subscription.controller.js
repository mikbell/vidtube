import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import Subscription from "../models/subscription.model.js";
import User from "../models/user.model.js";

// Toggle subscription to a channel
const toggleSubscription = async (req, res, next) => {
  try {
  const { channelId } = req.params;

  const channel = await User.findById(channelId);
  if (!channel) {
    throw new ApiError(404, "Channel not found");
  }

  if (channelId === req.user._id.toString()) {
    throw new ApiError(400, "You cannot subscribe to your own channel");
  }

  const result = await Subscription.toggleSubscription(
    req.user._id,
    channelId
  );

  return res.status(200).json(new ApiResponse(200, result, result.message));
  } catch (error) {
    next(error);
  }
};

// Get user subscriptions
const getUserSubscriptions = async (req, res, next) => {
  try {
  const { subscriberId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const user = await User.findById(subscriberId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const subscriptions = await Subscription.getUserSubscriptions(subscriberId, {
    page: parseInt(page),
    limit: parseInt(limit),
  });

  const total = await Subscription.countDocuments({ subscriber: subscriberId });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        subscriptions,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Subscriptions fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Get channel subscribers
const getChannelSubscribers = async (req, res, next) => {
  try {
  const { channelId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const channel = await User.findById(channelId);
  if (!channel) {
    throw new ApiError(404, "Channel not found");
  }

  const subscribers = await Subscription.find({ subscribedTo: channelId })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("subscriber", "userName avatar fullName subscribersCount");

  const total = await Subscription.countDocuments({ subscribedTo: channelId });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        subscribers: subscribers.map((sub) => sub.subscriber),
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
      "Subscribers fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

// Check subscription status
const checkSubscriptionStatus = async (req, res, next) => {
  try {
  const { channelId } = req.params;

  const isSubscribed = await Subscription.isSubscribed(
    req.user._id,
    channelId
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { subscribed: isSubscribed },
        "Subscription status fetched successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Toggle notification settings for subscription
const toggleNotifications = async (req, res, next) => {
  try {
  const { channelId } = req.params;

  const subscription = await Subscription.findOne({
    subscriber: req.user._id,
    subscribedTo: channelId,
  });

  if (!subscription) {
    throw new ApiError(404, "Subscription not found");
  }

  subscription.notificationsEnabled = !subscription.notificationsEnabled;
  await subscription.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        subscription,
        "Notification settings updated successfully"
      )
    );
  } catch (error) {
    next(error);
  }
};

// Get subscription feed (videos from subscribed channels)
const getSubscriptionFeed = async (req, res, next) => {
  try {
  const { page = 1, limit = 20 } = req.query;

  const subscriptions = await Subscription.find({
    subscriber: req.user._id,
  }).select("subscribedTo");

  const channelIds = subscriptions.map((sub) => sub.subscribedTo);

  const Video = (await import("../models/video.model.js")).default;
  const videos = await Video.find({
    owner: { $in: channelIds },
    isPublished: true,
  })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit))
    .populate("owner", "userName avatar fullName");

  const total = await Video.countDocuments({
    owner: { $in: channelIds },
    isPublished: true,
  });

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
      "Subscription feed fetched successfully"
    )
  );
  } catch (error) {
    next(error);
  }
};

export {
  toggleSubscription,
  getUserSubscriptions,
  getChannelSubscribers,
  checkSubscriptionStatus,
  toggleNotifications,
  getSubscriptionFeed,
};
