import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    subscriber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Subscriber is required"],
      index: true,
    },
    subscribedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Subscribed channel is required"],
      index: true,
    },
    notificationsEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Validation: prevent self-subscription
subscriptionSchema.pre("save", function (next) {
  if (this.subscriber.equals(this.subscribedTo)) {
    return next(new Error("Users cannot subscribe to themselves"));
  }
  next();
});

// Compound index to prevent duplicate subscriptions and improve query performance
subscriptionSchema.index(
  { subscriber: 1, subscribedTo: 1 },
  { unique: true }
);

// Index for getting all subscriptions of a user
subscriptionSchema.index({ subscriber: 1, createdAt: -1 });

// Index for getting all subscribers of a channel
subscriptionSchema.index({ subscribedTo: 1, createdAt: -1 });

// Post-save hook to increment subscriber count
subscriptionSchema.post("save", async function (doc) {
  await mongoose
    .model("User")
    .findByIdAndUpdate(doc.subscribedTo, { $inc: { subscribersCount: 1 } });
});

// Pre-remove hook to decrement subscriber count
subscriptionSchema.pre("remove", async function (next) {
  await mongoose
    .model("User")
    .findByIdAndUpdate(this.subscribedTo, { $inc: { subscribersCount: -1 } });
  next();
});

// Static method to toggle subscription
subscriptionSchema.statics.toggleSubscription = async function (
  subscriberId,
  channelId
) {
  if (subscriberId === channelId) {
    throw new Error("Users cannot subscribe to themselves");
  }

  const existingSubscription = await this.findOne({
    subscriber: subscriberId,
    subscribedTo: channelId,
  });

  if (existingSubscription) {
    await existingSubscription.remove();
    return { subscribed: false, message: "Unsubscribed successfully" };
  } else {
    await this.create({
      subscriber: subscriberId,
      subscribedTo: channelId,
    });
    return { subscribed: true, message: "Subscribed successfully" };
  }
};

// Static method to get user subscriptions
subscriptionSchema.statics.getUserSubscriptions = async function (
  userId,
  options = {}
) {
  const { page = 1, limit = 20 } = options;
  const skip = (page - 1) * limit;

  return await this.find({ subscriber: userId })
    .populate("subscribedTo", "userName avatar subscribersCount")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Static method to check if user is subscribed
subscriptionSchema.statics.isSubscribed = async function (
  subscriberId,
  channelId
) {
  const subscription = await this.findOne({
    subscriber: subscriberId,
    subscribedTo: channelId,
  });
  return !!subscription;
};

export default mongoose.model("Subscription", subscriptionSchema);
