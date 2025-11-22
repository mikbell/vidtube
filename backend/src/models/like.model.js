import mongoose from "mongoose";

const likeSchema = new mongoose.Schema(
  {
    video: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Video",
      index: true,
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      index: true,
    },
    tweet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tweet",
      index: true,
    },
    likedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      index: true,
    },
    likeType: {
      type: String,
      enum: ["like", "dislike"],
      default: "like",
    },
  },
  { timestamps: true }
);

// Validation: ensure only one of video, comment, or tweet is set
likeSchema.pre("save", function (next) {
  const fieldsSet = [this.video, this.comment, this.tweet].filter(
    (field) => field != null
  ).length;

  if (fieldsSet !== 1) {
    return next(
      new Error("Exactly one of video, comment, or tweet must be set")
    );
  }
  next();
});

// Compound indexes to prevent duplicate likes and improve query performance
likeSchema.index({ video: 1, likedBy: 1 }, { unique: true, sparse: true });
likeSchema.index({ comment: 1, likedBy: 1 }, { unique: true, sparse: true });
likeSchema.index({ tweet: 1, likedBy: 1 }, { unique: true, sparse: true });

// Additional indexes for performance
likeSchema.index({ likedBy: 1, createdAt: -1 });

// Post-save hook to update like counts
likeSchema.post("save", async function (doc) {
  const increment = doc.likeType === "like" ? 1 : 0;
  const incrementDislike = doc.likeType === "dislike" ? 1 : 0;

  if (doc.video) {
    await mongoose.model("Video").findByIdAndUpdate(doc.video, {
      $inc: { likesCount: increment, dislikesCount: incrementDislike },
    });
  } else if (doc.comment) {
    await mongoose.model("Comment").findByIdAndUpdate(doc.comment, {
      $inc: { likesCount: increment },
    });
  } else if (doc.tweet) {
    await mongoose.model("Tweet").findByIdAndUpdate(doc.tweet, {
      $inc: { likesCount: increment },
    });
  }
});

// Pre-remove hook to decrement like counts
likeSchema.pre("remove", async function (next) {
  const decrement = this.likeType === "like" ? -1 : 0;
  const decrementDislike = this.likeType === "dislike" ? -1 : 0;

  if (this.video) {
    await mongoose.model("Video").findByIdAndUpdate(this.video, {
      $inc: { likesCount: decrement, dislikesCount: decrementDislike },
    });
  } else if (this.comment) {
    await mongoose.model("Comment").findByIdAndUpdate(this.comment, {
      $inc: { likesCount: decrement },
    });
  } else if (this.tweet) {
    await mongoose.model("Tweet").findByIdAndUpdate(this.tweet, {
      $inc: { likesCount: decrement },
    });
  }
  next();
});

// Static method to toggle like
likeSchema.statics.toggleLike = async function (userId, targetId, targetType) {
  const query = { likedBy: userId };
  query[targetType] = targetId;

  const existingLike = await this.findOne(query);

  if (existingLike) {
    await existingLike.remove();
    return { liked: false, message: "Like removed" };
  } else {
    await this.create(query);
    return { liked: true, message: "Liked successfully" };
  }
};

export default mongoose.model("Like", likeSchema);
