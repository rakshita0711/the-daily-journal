
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Blog = require("./models/blog");

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Verify admin login token
const verifyAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Access denied. Please log in.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired login.",
    });
  }
};

// Admin login API
app.post("/api/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email !== process.env.ADMIN_EMAIL ||
      !password ||
      !(await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH))
    ) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      { email },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.json({
      token,
      message: "Login successful.",
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed." });
  }
});

// Test route
app.get("/", (req, res) => {
  res.send("The Daily Journal API is running!");
});

// Convert MongoDB document into frontend-friendly data
const formatBlog = (blog) => ({
  id: blog._id.toString(),
  title: blog.title,
  category: blog.category,
  author: blog.author,
  image: blog.image,
  description: blog.description,
  content: blog.content,
  readTime: blog.readTime,
  status: blog.status || "published",
  date: blog.createdAt
    ? new Date(blog.createdAt).toLocaleDateString("en-US", {
        month: "long",
        day: "2-digit",
        year: "numeric",
      })
    : "",
});

// GET: Public website - fetch published blogs only
app.get("/api/blogs", async (req, res) => {
  try {
    const blogs = await Blog.find({
      status: "published",
    }).sort({ createdAt: -1 });

    res.json(blogs.map(formatBlog));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Admin - fetch all blogs (draft and published)
app.get("/api/admin/blogs", verifyAdmin, async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });

    res.json(blogs.map(formatBlog));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Fetch one published blog for public website
app.get("/api/blogs/:id", async (req, res) => {
  try {
    const blog = await Blog.findOne({
      _id: req.params.id,
      status: "published",
    });

    if (!blog) {
      return res.status(404).json({
        message: "Blog not found.",
      });
    }

    res.json(formatBlog(blog));
  } catch (error) {
    res.status(400).json({ message: "Invalid blog ID." });
  }
});

// POST: Add a new blog
app.post("/api/blogs", verifyAdmin, async (req, res) => {
  try {
    const blog = new Blog({
      ...req.body,
      status: req.body.status === "draft" ? "draft" : "published",
    });

    const savedBlog = await blog.save();

    res.status(201).json(formatBlog(savedBlog));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT: Update a blog
app.put("/api/blogs/:id", verifyAdmin, async (req, res) => {
  try {
    const updatedBlog = await Blog.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedBlog) {
      return res.status(404).json({
        message: "Blog not found.",
      });
    }

    res.json(formatBlog(updatedBlog));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE: Delete a blog
app.delete("/api/blogs/:id", verifyAdmin, async (req, res) => {
  try {
    const deletedBlog = await Blog.findByIdAndDelete(req.params.id);

    if (!deletedBlog) {
      return res.status(404).json({
        message: "Blog not found.",
      });
    }

    res.json({
      message: "Blog deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Connect to MongoDB and start server
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connected successfully!");

    app.listen(process.env.PORT || 5000, () => {
      console.log(
        `Server running on port ${process.env.PORT || 5000}`
      );
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
