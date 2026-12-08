
const mongoose = require("mongoose");

const readingTimeSchema = new mongoose.Schema(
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
    seconds: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

readingTimeSchema.index(
  { blogId: 1, visitorId: 1 },
  { unique: true }
);

module.exports = mongoose.model("ReadingTime", readingTimeSchema);
