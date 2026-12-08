
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Blog = require("./models/blog");
const Reaction = require("./models/reaction");
const ReadingStreak = require("./models/readingStreak");
const ReadingTime = require("./models/readingTime");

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


// POST: Save or update an article reaction
app.post("/api/blogs/:id/reactions", async (req, res) => {
  try {
    const { visitorId, reaction } = req.body;
    const blogId = req.params.id;

    const allowedReactions = [
      "love",
      "helpful",
      "interesting",
      "inspiring",
    ];

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(400).json({ message: "Invalid article ID." });
    }

    if (!visitorId || typeof visitorId !== "string" || visitorId.length > 100) {
      return res.status(400).json({ message: "Invalid visitor ID." });
    }

    if (!allowedReactions.includes(reaction)) {
      return res.status(400).json({ message: "Invalid reaction." });
    }

    const blog = await Blog.findOne({
      _id: blogId,
      status: "published",
    });

    if (!blog) {
      return res.status(404).json({ message: "Article not found." });
    }

    await Reaction.findOneAndUpdate(
      { blogId, visitorId },
      { reaction },
      { upsert: true, new: true, runValidators: true }
    );

    const results = await Reaction.aggregate([
      { $match: { blogId: new mongoose.Types.ObjectId(blogId) } },
      {
        $group: {
          _id: "$reaction",
          count: { $sum: 1 },
        },
      },
    ]);

    const reactionCounts = {
      love: 0,
      helpful: 0,
      interesting: 0,
      inspiring: 0,
    };

    results.forEach((item) => {
      reactionCounts[item._id] = item.count;
    });

    res.json({
      message: "Reaction saved successfully.",
      reactions: reactionCounts,
      yourReaction: reaction,
    });
  } catch (error) {
    console.error("Save reaction error:", error);
    res.status(500).json({
      message: "Unable to save reaction.",
    });
  }
});



// GET: Fetch article reaction counts and visitor's reaction
app.get("/api/blogs/:id/reactions", async (req, res) => {
  try {
    const { visitorId } = req.query;
    const blogId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(400).json({ message: "Invalid article ID." });
    }

    const blog = await Blog.findOne({
      _id: blogId,
      status: "published",
    });

    if (!blog) {
      return res.status(404).json({ message: "Article not found." });
    }

    const results = await Reaction.aggregate([
      { $match: { blogId: new mongoose.Types.ObjectId(blogId) } },
      {
        $group: {
          _id: "$reaction",
          count: { $sum: 1 },
        },
      },
    ]);

    const reactionCounts = {
      love: 0,
      helpful: 0,
      interesting: 0,
      inspiring: 0,
    };

    results.forEach((item) => {
      reactionCounts[item._id] = item.count;
    });

    let yourReaction = null;

    if (visitorId && typeof visitorId === "string" && visitorId.length <= 100) {
      const existing = await Reaction.findOne({ blogId, visitorId });
      yourReaction = existing?.reaction || null;
    }

    res.json({
      reactions: reactionCounts,
      yourReaction,
    });
  } catch (error) {
    console.error("Fetch reactions error:", error);
    res.status(500).json({
      message: "Unable to fetch reactions.",
    });
  }
});


// POST: Record reading activity
app.post("/api/reading-streak", async (req, res) => {
  try {
    const { visitorId, blogId } = req.body;

    if (
      !visitorId ||
      typeof visitorId !== "string" ||
      visitorId.length > 100
    ) {
      return res.status(400).json({
        message: "Invalid visitor ID.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res.status(400).json({
        message: "Invalid article ID.",
      });
    }

    const blog = await Blog.findOne({
      _id: blogId,
      status: "published",
    });

    if (!blog) {
      return res.status(404).json({
        message: "Article not found.",
      });
    }

    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    await ReadingStreak.findOneAndUpdate(
      { visitorId },
      {
        $addToSet: { readingDates: today },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );

    res.json({
      message: "Reading activity recorded.",
      date: today,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to record reading activity.",
    });
  }
});

// GET: Fetch reading streak statistics
app.get("/api/reading-streak/:visitorId", async (req, res) => {
  try {
    const { visitorId } = req.params;

    if (!visitorId || visitorId.length > 100) {
      return res.status(400).json({
        message: "Invalid visitor ID.",
      });
    }

    const record = await ReadingStreak.findOne({ visitorId });

    const dates = record?.readingDates || [];
    const sortedDates = [...new Set(dates)].sort();

    const dateSet = new Set(sortedDates);

    const today = new Date();
    const todayKey = today.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const yesterdayKey = yesterday.toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    let currentStreak = 0;
    let longestStreak = 0;

    let runningStreak = 0;
    let previousDate = null;

    sortedDates.forEach((date) => {
      const currentDate = new Date(`${date}T00:00:00Z`);

      if (
        previousDate &&
        (currentDate - previousDate) / 86400000 === 1
      ) {
        runningStreak++;
      } else {
        runningStreak = 1;
      }

      longestStreak = Math.max(longestStreak, runningStreak);
      previousDate = currentDate;
    });

    if (dateSet.has(todayKey)) {
      let checkDate = new Date(`${todayKey}T00:00:00Z`);

      while (dateSet.has(checkDate.toISOString().slice(0, 10))) {
        currentStreak++;

        checkDate.setUTCDate(checkDate.getUTCDate() - 1);
      }
    }

    res.json({
      currentStreak,
      longestStreak,
      totalReadingDays: sortedDates.length,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch reading streak.",
    });
  }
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


// Save reading time
app.post("/api/blogs/:id/reading-time", async (req, res) => {
  try {
    const { visitorId, seconds } = req.body;
    const { id } = req.params;

    if (!visitorId || !Number.isFinite(seconds) || seconds < 0) {
      return res.status(400).json({
        message: "Valid visitorId and seconds are required",
      });
    }

    const blog = await Blog.findById(id);

    if (!blog) {
      return res.status(404).json({ message: "Article not found" });
    }

    const readingTime = await ReadingTime.findOneAndUpdate(
      { blogId: id, visitorId },
      { $set: { seconds } },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({
      message: "Reading time saved successfully",
      seconds: readingTime.seconds,
    });
  } catch (error) {
    console.error("Reading time save error:", error);
    res.status(500).json({ message: "Failed to save reading time" });
  }
});



// Get saved reading time
app.get("/api/blogs/:id/reading-time/:visitorId", async (req, res) => {
  try {
    const { id, visitorId } = req.params;

    const readingTime = await ReadingTime.findOne({
      blogId: id,
      visitorId,
    });

    res.json({
      seconds: readingTime ? readingTime.seconds : 0,
    });
  } catch (error) {
    console.error("Reading time fetch error:", error);
    res.status(500).json({
      message: "Failed to fetch reading time",
    });
  }
});


// Reset reading time
app.delete("/api/blogs/:id/reading-time/:visitorId", async (req, res) => {
  try {
    const { id, visitorId } = req.params;

    await ReadingTime.findOneAndDelete({
      blogId: id,
      visitorId,
    });

    res.json({
      message: "Reading time reset successfully",
      seconds: 0,
    });
  } catch (error) {
    console.error("Reading time reset error:", error);
    res.status(500).json({
      message: "Failed to reset reading time",
    });
  }
});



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
