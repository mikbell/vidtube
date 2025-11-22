import mongoose from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const tweetSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, "Tweet content is required"],
      trim: true,
      minlength: [1, "Tweet cannot be empty"],
      maxlength: [280, "Tweet cannot exceed 280 characters"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
      index: true,
    },
    images: [
      {
        type: String,
        trim: true,
      },
    ],
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    retweetsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    repliesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    parentTweet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tweet",
      default: null,
      index: true,
    },
    isRetweet: {
      type: Boolean,
      default: false,
    },
    originalTweet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tweet",
    },
    hashtags: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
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
tweetSchema.index({ owner: 1, createdAt: -1 });
tweetSchema.index({ parentTweet: 1, createdAt: 1 });
tweetSchema.index({ hashtags: 1, createdAt: -1 });
tweetSchema.index({ mentions: 1, createdAt: -1 });
tweetSchema.index({ isDeleted: 1, createdAt: -1 });

// Virtual for replies
tweetSchema.virtual("replies", {
  ref: "Tweet",
  localField: "_id",
  foreignField: "parentTweet",
});

// Pre-save hook to extract hashtags and mentions
tweetSchema.pre("save", function (next) {
  if (this.isModified("content")) {
    const hashtagRegex = /#(\w+)/g;
    const mentionRegex = /@(\w+)/g;

    const hashtags = [];
    let match;
    while ((match = hashtagRegex.exec(this.content)) !== null) {
      hashtags.push(match[1].toLowerCase());
    }
    this.hashtags = [...new Set(hashtags)];
  }
  next();
});

// Post-save hook to increment parent tweet replies count
tweetSchema.post("save", async function (doc) {
  if (doc.parentTweet) {
    await mongoose
      .model("Tweet")
      .findByIdAndUpdate(doc.parentTweet, { $inc: { repliesCount: 1 } });
  }

  if (doc.isRetweet && doc.originalTweet) {
    await mongoose
      .model("Tweet")
      .findByIdAndUpdate(doc.originalTweet, { $inc: { retweetsCount: 1 } });
  }
});

// Pre-remove hook to decrement counts
tweetSchema.pre("remove", async function (next) {
  if (this.parentTweet) {
    await mongoose
      .model("Tweet")
      .findByIdAndUpdate(this.parentTweet, { $inc: { repliesCount: -1 } });
  }

  if (this.isRetweet && this.originalTweet) {
    await mongoose
      .model("Tweet")
      .findByIdAndUpdate(this.originalTweet, { $inc: { retweetsCount: -1 } });
  }
  next();
});

// Plugin for pagination
tweetSchema.plugin(mongooseAggregatePaginate);

// Static method to get user timeline
tweetSchema.statics.getUserTimeline = async function (userId, options = {}) {
  const { page = 1, limit = 20 } = options;
  const skip = (page - 1) * limit;

  return await this.find({
    owner: userId,
    parentTweet: null,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("owner", "userName avatar");
};

// Static method to get trending hashtags
tweetSchema.statics.getTrendingHashtags = async function (limit = 10) {
  return await this.aggregate([
    { $match: { isDeleted: false } },
    { $unwind: "$hashtags" },
    { $group: { _id: "$hashtags", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
};

export default mongoose.model("Tweet", tweetSchema);
