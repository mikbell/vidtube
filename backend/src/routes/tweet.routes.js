import { Router } from "express";
import {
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
} from "../controllers/tweet.controller.js";
import { verifyJWT, optionalAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllTweets);
router.route("/user/:userId").get(getUserTweets);
router.route("/trending-hashtags").get(getTrendingHashtags);
router.route("/hashtag/:hashtag").get(getTweetsByHashtag);
router.route("/:tweetId").get(getTweetById);
router.route("/:tweetId/replies").get(getTweetReplies);

// Protected routes
router.route("/").post(verifyJWT, createTweet);
router.route("/:tweetId").patch(verifyJWT, updateTweet);
router.route("/:tweetId").delete(verifyJWT, deleteTweet);
router.route("/:tweetId/retweet").post(verifyJWT, retweet);

export default router;
