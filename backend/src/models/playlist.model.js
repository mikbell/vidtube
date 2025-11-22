import mongoose from "mongoose";

const playlistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Playlist name is required"],
      trim: true,
      minlength: [3, "Playlist name must be at least 3 characters"],
      maxlength: [100, "Playlist name cannot exceed 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: "",
    },
    videos: [
      {
        video: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Video",
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    thumbnail: {
      type: String,
      trim: true,
    },
    privacy: {
      type: String,
      enum: ["public", "private", "unlisted"],
      default: "public",
      index: true,
    },
    videosCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalViews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
playlistSchema.index({ owner: 1, createdAt: -1 });
playlistSchema.index({ privacy: 1, createdAt: -1 });
playlistSchema.index({ owner: 1, privacy: 1 });

// Virtual for duration
playlistSchema.virtual("totalDuration").get(function () {
  return this.videos.reduce((total, item) => {
    return total + (item.video?.duration || 0);
  }, 0);
});

// Pre-save hook to update videos count
playlistSchema.pre("save", function (next) {
  if (this.isModified("videos")) {
    this.videosCount = this.videos.length;
  }
  next();
});

// Static method to add video to playlist
playlistSchema.statics.addVideo = async function (playlistId, videoId) {
  const playlist = await this.findById(playlistId);
  if (!playlist) {
    throw new Error("Playlist not found");
  }

  const videoExists = playlist.videos.some((item) =>
    item.video.equals(videoId)
  );
  if (videoExists) {
    throw new Error("Video already exists in playlist");
  }

  playlist.videos.push({ video: videoId, addedAt: new Date() });
  playlist.videosCount = playlist.videos.length;
  await playlist.save();

  return playlist;
};

// Static method to remove video from playlist
playlistSchema.statics.removeVideo = async function (playlistId, videoId) {
  const playlist = await this.findById(playlistId);
  if (!playlist) {
    throw new Error("Playlist not found");
  }

  playlist.videos = playlist.videos.filter(
    (item) => !item.video.equals(videoId)
  );
  playlist.videosCount = playlist.videos.length;
  await playlist.save();

  return playlist;
};

// Static method to reorder videos
playlistSchema.statics.reorderVideos = async function (
  playlistId,
  videoIds
) {
  const playlist = await this.findById(playlistId);
  if (!playlist) {
    throw new Error("Playlist not found");
  }

  const reorderedVideos = videoIds.map((videoId) => {
    const existingVideo = playlist.videos.find((item) =>
      item.video.equals(videoId)
    );
    return existingVideo || { video: videoId, addedAt: new Date() };
  });

  playlist.videos = reorderedVideos;
  await playlist.save();

  return playlist;
};

// Static method to get user playlists
playlistSchema.statics.getUserPlaylists = async function (
  userId,
  includePrivate = false
) {
  const query = { owner: userId };
  if (!includePrivate) {
    query.privacy = { $ne: "private" };
  }

  return await this.find(query)
    .sort({ createdAt: -1 })
    .populate("owner", "userName avatar");
};

export default mongoose.model("Playlist", playlistSchema);
