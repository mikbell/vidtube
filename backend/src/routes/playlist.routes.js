import { Router } from "express";
import {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  updatePlaylist,
  deletePlaylist,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  reorderPlaylistVideos,
  getAllPlaylists,
} from "../controllers/playlist.controller.js";
import { verifyJWT, optionalAuth } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes
router.route("/").get(getAllPlaylists);
router.route("/:playlistId").get(optionalAuth, getPlaylistById);
router.route("/user/:userId").get(optionalAuth, getUserPlaylists);

// Protected routes
router.route("/").post(verifyJWT, createPlaylist);
router.route("/:playlistId").patch(verifyJWT, updatePlaylist);
router.route("/:playlistId").delete(verifyJWT, deletePlaylist);
router.route("/:playlistId/video/:videoId").post(verifyJWT, addVideoToPlaylist);
router
  .route("/:playlistId/video/:videoId")
  .delete(verifyJWT, removeVideoFromPlaylist);
router.route("/:playlistId/reorder").patch(verifyJWT, reorderPlaylistVideos);

export default router;
