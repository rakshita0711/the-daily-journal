
require("dotenv").config();
const mongoose = require("mongoose");
const Blog = require("./models/Blog");

async function seedBlogs() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected!");

    const { blogs } = await import("../src/data/blogs.js");

    const blogData = blogs.map((blog) => ({
      title: blog.title,
      category: blog.category,
      author: blog.author,
      image: blog.image,
      description: blog.description,
      content: blog.content,
      readTime: blog.readTime,
    }));

    const result = await Blog.insertMany(blogData);

    console.log(`${result.length} blogs restored successfully!`);

    await mongoose.disconnect();
  } catch (error) {
    console.error("Restoration error:", error);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
}

seedBlogs();
