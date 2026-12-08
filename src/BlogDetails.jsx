
import { useParams, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import "./App.css";
import { getVisitorId } from "./utils/visitorId";

const reactionOptions = [
  { type: "love", emoji: "❤️", label: "Love" },
  { type: "helpful", emoji: "👍", label: "Helpful" },
  { type: "interesting", emoji: "💡", label: "Interesting" },
  { type: "inspiring", emoji: "🔥", label: "Inspiring" },
];

function BlogDetails() {
  const { id } = useParams();

  const [readingProgress, setReadingProgress] = useState(0);
  const [readingTime, setReadingTime] = useState(0);
  const [readingTimeLoaded, setReadingTimeLoaded] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const readingTimeRef = useRef(0);

  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Article reactions
  const [reactions, setReactions] = useState({
    love: 0,
    helpful: 0,
    interesting: 0,
    inspiring: 0,
  });

  const [yourReaction, setYourReaction] = useState(null);
  const [reactionLoading, setReactionLoading] = useState(false);

  const theme = localStorage.getItem("journal-theme") || "light";

  // Keep the latest reading time available for saving
  useEffect(() => {
    readingTimeRef.current = readingTime;
  }, [readingTime]);

  // Reading progress
  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      const progress =
        docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

      setReadingProgress(Math.min(100, Math.max(0, progress)));
    };

    window.addEventListener("scroll", updateProgress);
    updateProgress();

    return () => {
      window.removeEventListener("scroll", updateProgress);
    };
  }, []);

  // Fetch selected blog from MongoDB
  useEffect(() => {
    const fetchBlog = async () => {
      try {
        setLoading(true);
        setError("");
        setBlog(null);

        const response = await fetch(
          `https://the-daily-journal-6xrc.onrender.com/api/blogs/${id}`
        );

        if (!response.ok) {
          throw new Error("Blog not found");
        }

        const data = await response.json();
        setBlog(data);
      } catch (error) {
        console.error("Error fetching blog:", error);
        setError("Sorry, this article is unavailable.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [id]);

  // Load saved reading time from MongoDB
  useEffect(() => {
    const loadReadingTime = async () => {
      const visitorId = getVisitorId();

      setReadingTime(0);
      readingTimeRef.current = 0;
      setReadingTimeLoaded(false);

      try {
        const response = await fetch(
          `http://localhost:5000/api/blogs/${id}/reading-time/${visitorId}`
        );

        if (!response.ok) {
          throw new Error("Failed to load reading time");
        }

        const data = await response.json();

        setReadingTime(data.seconds || 0);
        readingTimeRef.current = data.seconds || 0;
      } catch (error) {
        console.error("Reading time fetch error:", error);
      } finally {
        setReadingTimeLoaded(true);
      }
    };

    loadReadingTime();
  }, [id]);

  // Track actual reading time
  useEffect(() => {
    if (!blog || !readingTimeLoaded) return;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setReadingTime((previousTime) => previousTime + 1);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [blog, id, readingTimeLoaded]);

  // Save reading time to MongoDB every 5 seconds
  useEffect(() => {
    if (!blog || !readingTimeLoaded) return;

    const visitorId = getVisitorId();

    const saveReadingTime = () => {
      fetch(
        `http://localhost:5000/api/blogs/${id}/reading-time`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            visitorId,
            seconds: readingTimeRef.current,
          }),
          keepalive: true,
        }
      ).catch((error) => {
        console.error("Reading time save error:", error);
      });
    };

    const saveInterval = setInterval(saveReadingTime, 5000);

    return () => {
      clearInterval(saveInterval);
      saveReadingTime();
    };
  }, [blog, id, readingTimeLoaded]);

  // Reset reading time
  const handleResetReadingTime = async () => {
    if (resetLoading) return;

    const confirmReset = window.confirm(
      "Are you sure you want to reset your reading time for this article?"
    );

    if (!confirmReset) return;

    try {
      setResetLoading(true);

      const visitorId = getVisitorId();

      const response = await fetch(
        `http://localhost:5000/api/blogs/${id}/reading-time/${visitorId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to reset reading time");
      }

      setReadingTime(0);
      readingTimeRef.current = 0;

      console.log("Reading time reset successfully!");
    } catch (error) {
      console.error("Reading time reset error:", error);
      alert("Unable to reset reading time. Please try again.");
    } finally {
      setResetLoading(false);
    }
  };

  // Save reading activity in MongoDB
  useEffect(() => {
    if (!blog) return;

    const recordActivity = async () => {
      try {
        const visitorId = getVisitorId();

        const response = await fetch(
          "http://localhost:5000/api/reading-streak",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              visitorId,
              blogId: id,
            }),
          }
        );

        if (!response.ok) {
          throw new Error("Unable to save reading activity");
        }

        console.log("Reading activity saved in MongoDB!");

        window.dispatchEvent(new Event("reading-streak-updated"));
      } catch (error) {
        console.error("Reading activity error:", error);
      }
    };

    recordActivity();
  }, [blog, id]);

  // Fetch existing article reactions
  useEffect(() => {
    if (!blog) return;

    const fetchReactions = async () => {
      try {
        const visitorId = getVisitorId();

        const response = await fetch(
          `http://localhost:5000/api/blogs/${id}/reactions?visitorId=${encodeURIComponent(visitorId)}`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch reactions");
        }

        const data = await response.json();

        setReactions(data.reactions);
        setYourReaction(data.yourReaction);
      } catch (error) {
        console.error("Reaction loading error:", error);
      }
    };

    fetchReactions();
  }, [blog, id]);

  // Submit or update an article reaction
  const handleReaction = async (reactionType) => {
    if (reactionLoading) return;

    try {
      setReactionLoading(true);

      const visitorId = getVisitorId();

      const response = await fetch(
        `http://localhost:5000/api/blogs/${id}/reactions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            visitorId,
            reaction: reactionType,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to save reaction");
      }

      const data = await response.json();

      setReactions(data.reactions);
      setYourReaction(data.yourReaction);

      console.log("Article reaction saved in MongoDB!");
    } catch (error) {
      console.error("Reaction error:", error);
    } finally {
      setReactionLoading(false);
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="not-found">
        <h2>Loading article...</h2>
      </div>
    );
  }

  // Error or blog not found
  if (error || !blog) {
    return (
      <div className="not-found">
        <h1>Blog Not Found</h1>
        <p>{error || "Sorry, this article is unavailable."}</p>
        <Link to="/">← Back to Home</Link>
      </div>
    );
  }

  return (
    <div className={`blog-detail-page ${theme}-theme`}>

      {/* Reading Progress Bar */}
      <div className="reading-progress-container">
        <div
          className="reading-progress-bar"
          style={{ width: `${readingProgress}%` }}
        ></div>
      </div>

      <nav className="detail-navbar">
        <Link to="/" className="back-link">
          ← The Daily Journal
        </Link>
      </nav>

      <article className="detail-content">

        <p className="section-label">
          {blog.category}
        </p>

        <h1>{blog.title}</h1>

        <div className="detail-meta">
          <span>By {blog.author}</span>
          <span>{blog.date}</span>
          <span>{blog.readTime}</span>
        </div>

        {blog.image && (
          <img
            src={blog.image}
            alt={blog.title}
            className="detail-image"
          />
        )}

        <p className="detail-description">
          {blog.description}
        </p>

        <div className="detail-text">
          {blog.content}
        </div>

        {/* Reading Time Tracker */}
        <div className="reading-time-tracker">
          <span>⏱️</span>

          <span>
            Time spent reading: {Math.floor(readingTime / 60)}m{" "}
            {readingTime % 60}s
          </span>

          <button
            type="button"
            onClick={handleResetReadingTime}
            disabled={resetLoading || !readingTimeLoaded}
            className="reset-reading-time-button"
          >
            {resetLoading ? "Resetting..." : "↻ Reset"}
          </button>
        </div>

        {/* Article Reactions */}
        <section className="article-reactions">
          <h2>How did you find this article?</h2>
          <p>Share your reaction with us!</p>

          <div className="reaction-buttons">
            {reactionOptions.map((item) => (
              <button
                key={item.type}
                type="button"
                className={`reaction-button ${
                  yourReaction === item.type ? "active" : ""
                }`}
                onClick={() => handleReaction(item.type)}
                disabled={reactionLoading}
                aria-pressed={yourReaction === item.type}
              >
                <span className="reaction-emoji">
                  {item.emoji}
                </span>

                <span className="reaction-label">
                  {item.label}
                </span>

                <span className="reaction-count">
                  {reactions[item.type] || 0}
                </span>
              </button>
            ))}
          </div>

          {yourReaction && (
            <p className="reaction-thank-you">
              Thank you for sharing your reaction! ❤️
            </p>
          )}
        </section>

        <Link to="/" className="back-link">
          ← Back to All Articles
        </Link>

      </article>
    </div>
  );
}

export default BlogDetails;
