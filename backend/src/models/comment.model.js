import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const commentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, "Content is required"],
      trim: true,
      minlength: [1, "Comment cannot be empty"],
      maxlength: [1000, "Comment cannot exceed 1000 characters"],
    },
    video: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Video",
      required: [true, "Video reference is required"],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    repliesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
commentSchema.index({ video: 1, createdAt: -1 });
commentSchema.index({ owner: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1, createdAt: 1 });
commentSchema.index({ video: 1, isPinned: -1, likesCount: -1 });

// Virtual for replies
commentSchema.virtual("replies", {
  ref: "Comment",
  localField: "_id",
  foreignField: "parentComment",
});

// Pre-save hook to increment replies count
commentSchema.pre("save", async function (next) {
  if (this.isNew && this.parentComment) {
    await mongoose
      .model("Comment")
      .findByIdAndUpdate(this.parentComment, { $inc: { repliesCount: 1 } });
  }
  next();
});

// Post-save hook to increment video comments count
commentSchema.post("save", async function (doc) {
  if (!doc.parentComment) {
    await mongoose
      .model("Video")
      .findByIdAndUpdate(doc.video, { $inc: { commentsCount: 1 } });
  }
});

// Pre-remove hook to decrement counts
commentSchema.pre("remove", async function (next) {
  if (this.parentComment) {
    await mongoose
      .model("Comment")
      .findByIdAndUpdate(this.parentComment, { $inc: { repliesCount: -1 } });
  } else {
    await mongoose
      .model("Video")
      .findByIdAndUpdate(this.video, { $inc: { commentsCount: -1 } });
  }
  next();
});

// Plugin for pagination
commentSchema.plugin(mongooseAggregatePaginate);

// Static method to get top comments
commentSchema.statics.getTopComments = async function (videoId, limit = 10) {
  return await this.find({
    video: videoId,
    parentComment: null,
    isDeleted: false,
  })
    .sort({ isPinned: -1, likesCount: -1, createdAt: -1 })
    .limit(limit)
    .populate("owner", "userName avatar");
};

export default mongoose.model("Comment", commentSchema);
