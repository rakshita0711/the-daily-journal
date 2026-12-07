
const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
    },

    author: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    readTime: {
      type: String,
      default: "5 min read",
    },
    status: {
  type: String,
  enum: ["draft", "published"],
  default: "published",
},
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Blog", blogSchema);
