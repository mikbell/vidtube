import { ApiResponse } from "../utils/apiResponse.js";
import { ApiError } from "../utils/apiError.js";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { uploadToCloudinary } from "../utils/cloudinary.js";

// Generate access and refresh tokens
const generateAccessAndRefreshTokens = async (userId) => {
  try {
    const user = await User.findById(userId).select("+password +refreshToken");
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(500, "Something went wrong while generating tokens");
  }
};

// Register user
const registerUser = async (req, res, next) => {
  try {
    const { firstName, lastName, userName, email, password } = req.body;

    if (
      [firstName, lastName, userName, email, password].some(
        (field) => !field || field.trim() === ""
      )
    ) {
      throw new ApiError(400, "All fields are required");
    }

    const existingUser = await User.findOne({
      $or: [{ userName }, { email }],
    });

    if (existingUser) {
      throw new ApiError(409, "User with email or username already exists");
    }

    const userData = {
      firstName,
      lastName,
      userName: userName.toLowerCase(),
      email: email.toLowerCase(),
      password,
    };

    // Handle optional file uploads and upload to Cloudinary
    if (req.files) {
      if (req.files.avatar && req.files.avatar[0]) {
        const avatarLocalPath = req.files.avatar[0].path;
        const avatarUpload = await uploadToCloudinary(avatarLocalPath);
        if (avatarUpload) {
          userData.avatar = avatarUpload.secure_url;
        }
      }
      if (req.files.cover && req.files.cover[0]) {
        const coverLocalPath = req.files.cover[0].path;
        const coverUpload = await uploadToCloudinary(coverLocalPath);
        if (coverUpload) {
          userData.cover = coverUpload.secure_url;
        }
      }
    }

    const user = await User.create(userData);

    const createdUser = await User.findById(user._id).select(
      "-password -refreshToken"
    );

    if (!createdUser) {
      throw new ApiError(500, "Something went wrong while registering user");
    }

    return res
      .status(201)
      .json(new ApiResponse(201, createdUser, "User registered successfully"));
  } catch (error) {
    next(error);
  }
};

// Login user
const loginUser = async (req, res, next) => {
  try {
    const { email, userName, password } = req.body;

    if ((!userName && !email) || !password) {
      throw new ApiError(400, "Username or email and password are required");
    }

    const user = await User.findOne({
      $or: [{ userName }, { email }],
    }).select("+password");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
      user._id
    );

    const loggedInUser = await User.findById(user._id).select(
      "-password -refreshToken"
    );

    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    };

    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refreshToken, options)
      .json(
        new ApiResponse(
          200,
          {
            user: loggedInUser,
            accessToken,
            refreshToken,
          },
          "User logged in successfully"
        )
      );
  } catch (error) {
    next(error);
  }
};

// Logout user
const logoutUser = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(
      req.user._id,
      {
        $unset: { refreshToken: 1 },
      },
      { new: true }
    );

    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    };

    return res
      .status(200)
      .clearCookie("accessToken", options)
      .clearCookie("refreshToken", options)
      .json(new ApiResponse(200, {}, "User logged out successfully"));
  } catch (error) {
    next(error);
  }
};

// Refresh access token
const refreshAccessToken = async (req, res, next) => {
  try {
    const incomingRefreshToken =
      req.cookies.refreshToken || req.body.refreshToken;

    if (!incomingRefreshToken) {
      throw new ApiError(401, "Unauthorized request");
    }

    try {
      const decodedToken = jwt.verify(
        incomingRefreshToken,
        process.env.REFRESH_TOKEN_SECRET
      );

      const user = await User.findById(decodedToken._id).select("+refreshToken");

      if (!user) {
        throw new ApiError(401, "Invalid refresh token");
      }

      if (incomingRefreshToken !== user.refreshToken) {
        throw new ApiError(401, "Refresh token is expired or used");
      }

      const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
        user._id
      );

      const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      };

      return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
          new ApiResponse(
            200,
            { accessToken, refreshToken },
            "Access token refreshed successfully"
          )
        );
    } catch (error) {
      throw new ApiError(401, error?.message || "Invalid refresh token");
    }
  } catch (error) {
    next(error);
  }
};

// Change password
const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      throw new ApiError(400, "Old password and new password are required");
    }

    const user = await User.findById(req.user._id).select("+password");

    const isPasswordCorrect = await user.comparePassword(oldPassword);

    if (!isPasswordCorrect) {
      throw new ApiError(400, "Invalid old password");
    }

    user.password = newPassword;
    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Password changed successfully"));
  } catch (error) {
    next(error);
  }
};

// Get current user
const getCurrentUser = async (req, res, next) => {
  try {
    return res
      .status(200)
      .json(new ApiResponse(200, req.user, "User fetched successfully"));
  } catch (error) {
    next(error);
  }
};

// Update account details
const updateAccountDetails = async (req, res, next) => {
  try {
    const { firstName, lastName, channelDescription } = req.body;

    const user = await User.findById(req.user._id);

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (channelDescription !== undefined)
      user.channelDescription = channelDescription;

    await user.save();

    return res
      .status(200)
      .json(new ApiResponse(200, user, "Account details updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Update avatar
const updateUserAvatar = async (req, res, next) => {
  try {
    const { avatar } = req.body;

    if (!avatar) {
      throw new ApiError(400, "Avatar URL is required");
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar },
      { new: true }
    ).select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, user, "Avatar updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Update cover image
const updateUserCoverImage = async (req, res, next) => {
  try {
    const { cover } = req.body;

    if (!cover) {
      throw new ApiError(400, "Cover image URL is required");
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { cover },
      { new: true }
    ).select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, user, "Cover image updated successfully"));
  } catch (error) {
    next(error);
  }
};

// Get user channel profile
const getUserChannelProfile = async (req, res, next) => {
  try {
    const { userName } = req.params;

    if (!userName?.trim()) {
      throw new ApiError(400, "Username is required");
    }

    const user = await User.findOne({ userName: userName.toLowerCase() }).select(
      "-password -refreshToken"
    );

    if (!user) {
      throw new ApiError(404, "Channel not found");
    }

    const Subscription = (await import("../models/subscription.model.js"))
      .default;

    const subscribersCount = await Subscription.countDocuments({
      subscribedTo: user._id,
    });

    const subscribedToCount = await Subscription.countDocuments({
      subscriber: user._id,
    });

    const isSubscribed = req.user
      ? await Subscription.isSubscribed(req.user._id, user._id)
      : false;

    const channelProfile = {
      ...user.toObject(),
      subscribersCount,
      subscribedToCount,
      isSubscribed,
    };

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          channelProfile,
          "Channel profile fetched successfully"
        )
      );
  } catch (error) {
    next(error);
  }
};

// Get watch history
const getWatchHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const user = await User.findById(req.user._id)
      .populate({
        path: "watchHistory.video",
        populate: { path: "owner", select: "userName avatar fullName" },
      })
      .select("watchHistory");

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const watchHistory = user.watchHistory
      .filter((item) => item.video)
      .sort((a, b) => b.watchedAt - a.watchedAt)
      .slice(
        (parseInt(page) - 1) * parseInt(limit),
        parseInt(page) * parseInt(limit)
      );

    return res
      .status(200)
      .json(
        new ApiResponse(200, watchHistory, "Watch history fetched successfully")
      );
  } catch (error) {
    next(error);
  }
};

// Add video to watch history
const addToWatchHistory = async (req, res, next) => {
  try {
    const { videoId } = req.params;

    const Video = (await import("../models/video.model.js")).default;
    const video = await Video.findById(videoId);

    if (!video) {
      throw new ApiError(404, "Video not found");
    }

    const user = await User.findById(req.user._id);

    const existingIndex = user.watchHistory.findIndex(
      (item) => item.video.toString() === videoId
    );

    if (existingIndex !== -1) {
      user.watchHistory.splice(existingIndex, 1);
    }

    user.watchHistory.unshift({
      video: videoId,
      watchedAt: new Date(),
    });

    if (user.watchHistory.length > 100) {
      user.watchHistory = user.watchHistory.slice(0, 100);
    }

    await user.save();

    return res
      .status(200)
      .json(
        new ApiResponse(200, {}, "Video added to watch history successfully")
      );
  } catch (error) {
    next(error);
  }
};

// Clear watch history
const clearWatchHistory = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $set: { watchHistory: [] },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Watch history cleared successfully"));
  } catch (error) {
    next(error);
  }
};

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changePassword,
  getCurrentUser,
  updateAccountDetails,
  updateUserAvatar,
  updateUserCoverImage,
  getUserChannelProfile,
  getWatchHistory,
  addToWatchHistory,
  clearWatchHistory,
};
