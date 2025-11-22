import { Router } from "express";
import {
  toggleSubscription,
  getUserSubscriptions,
  getChannelSubscribers,
  checkSubscriptionStatus,
  toggleNotifications,
  getSubscriptionFeed,
} from "../controllers/subscription.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// All subscription routes require authentication
router.use(verifyJWT);

router.route("/channel/:channelId").post(toggleSubscription);
router.route("/user/:subscriberId").get(getUserSubscriptions);
router.route("/channel/:channelId/subscribers").get(getChannelSubscribers);
router.route("/channel/:channelId/status").get(checkSubscriptionStatus);
router.route("/channel/:channelId/notifications").patch(toggleNotifications);
router.route("/feed").get(getSubscriptionFeed);

export default router;
