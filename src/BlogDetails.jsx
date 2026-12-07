
import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import "./App.css";

function BlogDetails() {
  const { id } = useParams();

  const [readingProgress, setReadingProgress] = useState(0);
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const theme = localStorage.getItem("journal-theme") || "light";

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

        <Link to="/" className="back-link">
          ← Back to All Articles
        </Link>

      </article>
    </div>
  );
}

export default BlogDetails;
