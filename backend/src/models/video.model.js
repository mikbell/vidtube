import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const videoSchema = new mongoose.Schema(
  {
    videoFile: {
      type: String,
      required: [true, "Video file is required"],
      trim: true,
    },
    thumbnail: {
      type: String,
      required: [true, "Thumbnail is required"],
      trim: true,
    },
    cloudinaryVideoId: {
      type: String,
      trim: true,
    },
    cloudinaryThumbnailId: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
      index: "text",
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [5000, "Description cannot exceed 5000 characters"],
      index: "text",
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    duration: {
      type: Number,
      required: [true, "Duration is required"],
      min: [0, "Duration cannot be negative"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "Music",
        "Gaming",
        "Education",
        "Entertainment",
        "News",
        "Sports",
        "Technology",
        "Travel",
        "Comedy",
        "Film",
        "Other",
      ],
      default: "Other",
    },
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    language: {
      type: String,
      default: "en",
    },
    quality: {
      type: String,
      enum: ["360p", "480p", "720p", "1080p", "1440p", "2160p"],
      default: "720p",
    },
    publishedAt: {
      type: Date,
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    dislikesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentsCount: {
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
videoSchema.index({ owner: 1, createdAt: -1 });
videoSchema.index({ isPublished: 1, createdAt: -1 });
videoSchema.index({ views: -1 });
videoSchema.index({ likesCount: -1 });
videoSchema.index({ category: 1, isPublished: 1 });
videoSchema.index({ tags: 1 });
videoSchema.index({ title: "text", description: "text" });

// Virtual for comments
videoSchema.virtual("comments", {
  ref: "Comment",
  localField: "_id",
  foreignField: "video",
});

// Virtual for engagement rate
videoSchema.virtual("engagementRate").get(function () {
  if (this.views === 0) return 0;
  return ((this.likesCount + this.commentsCount) / this.views) * 100;
});

// Pre-save hook to set publishedAt
videoSchema.pre("save", function (next) {
  if (this.isModified("isPublished") && this.isPublished && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

// Plugin for pagination
videoSchema.plugin(mongooseAggregatePaginate);

// Static method to increment views
videoSchema.statics.incrementViews = async function (videoId) {
  return await this.findByIdAndUpdate(
    videoId,
    { $inc: { views: 1 } },
    { new: true }
  );
};

// Static method to get trending videos
videoSchema.statics.getTrending = async function (limit = 10) {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return await this.find({
    isPublished: true,
    createdAt: { $gte: oneDayAgo },
  })
    .sort({ views: -1, likesCount: -1 })
    .limit(limit)
    .populate("owner", "userName avatar");
};

export default mongoose.model("Video", videoSchema);
