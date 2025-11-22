import { Router } from "express";
import {
  getVideoComments,
  addComment,
  updateComment,
  deleteComment,
  togglePinComment,
  getCommentReplies,
} from "../controllers/comment.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.route("/video/:videoId").get(getVideoComments);
router.route("/:commentId/replies").get(getCommentReplies);

// Protected routes
router.route("/video/:videoId").post(verifyJWT, addComment);
router.route("/:commentId").patch(verifyJWT, updateComment);
router.route("/:commentId").delete(verifyJWT, deleteComment);
router.route("/:commentId/pin").patch(verifyJWT, togglePinComment);

export default router;
