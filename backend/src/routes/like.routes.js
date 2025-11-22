import { Router } from "express";
import {
  toggleVideoLike,
  toggleCommentLike,
  toggleTweetLike,
  getLikedVideos,
  checkVideoLike,
  checkCommentLike,
  checkTweetLike,
} from "../controllers/like.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// All like routes require authentication
router.use(verifyJWT);

// Toggle likes
router.route("/video/:videoId").post(toggleVideoLike);
router.route("/comment/:commentId").post(toggleCommentLike);
router.route("/tweet/:tweetId").post(toggleTweetLike);

// Check like status
router.route("/video/:videoId/status").get(checkVideoLike);
router.route("/comment/:commentId/status").get(checkCommentLike);
router.route("/tweet/:tweetId/status").get(checkTweetLike);

// Get liked videos
router.route("/videos").get(getLikedVideos);

export default router;
