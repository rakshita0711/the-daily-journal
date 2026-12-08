const mongoose = require("mongoose");

const reactionSchema = new mongoose.Schema(
  {
    blogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Blog",
      required: true,
    },

    visitorId: {
      type: String,
      required: true,
    },

    reaction: {
      type: String,
      enum: ["love", "helpful", "interesting", "inspiring"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// One reaction per visitor per article
reactionSchema.index(
  { blogId: 1, visitorId: 1 },
  { unique: true }
);

module.exports = mongoose.model("Reaction", reactionSchema);