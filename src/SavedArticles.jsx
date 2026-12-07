
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./App.css";

function SavedArticles() {
  const [blogs, setBlogs] = useState([]);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("savedBlogs")) || [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("journal-theme") || "light"
  );

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const response = await fetch(
          "https://the-daily-journal-6xrc.onrender.com/api/blogs"
        );

        if (!response.ok) {
          throw new Error("Unable to load articles");
        }

        const data = await response.json();
        setBlogs(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  const removeBookmark = (id) => {
    const updatedIds = savedIds.filter(
      (savedId) => savedId !== String(id)
    );

    setSavedIds(updatedIds);
    localStorage.setItem("savedBlogs", JSON.stringify(updatedIds));
  };

  const savedBlogs = blogs.filter((blog) =>
    savedIds.includes(String(blog.id))
  );

  return (
    <div className={`website ${theme}-theme saved-page`}>

      <header className="navbar">
        <Link to="/" className="logo">
          The Daily<span>Journal.</span>
        </Link>

        <Link to="/" className="back-link">
          ← Back to Home
        </Link>
      </header>

      <section className="articles-section">
        <div className="section-heading">
          <span className="eyebrow">YOUR PERSONAL COLLECTION</span>
          <h2>My Bookmarks ♡</h2>
          <p>Your favourite stories, all in one place.</p>
        </div>

        {loading ? (
          <p>Loading saved articles...</p>
        ) : savedBlogs.length === 0 ? (
          <div className="no-results">
            <h3>No saved articles yet</h3>
            <p>Explore articles and bookmark the ones you love.</p>

            <Link to="/" className="primary-button">
              Explore Articles →
            </Link>
          </div>
        ) : (
          <>
            <p className="pagination-info">
              You have saved {savedBlogs.length} article(s).
            </p>

            <div className="blog-grid">
              {savedBlogs.map((blog) => (
                <article className="blog-card" key={blog.id}>
                  <div className="blog-image">
                    {blog.image?.trim() && (
                      <img
                        src={blog.image}
                        alt={blog.title}
                        loading="lazy"
                      />
                    )}

                    <span className="blog-category">
                      {blog.category}
                    </span>

                    <button
                      className="bookmark-btn saved"
                      onClick={() => removeBookmark(blog.id)}
                      title="Remove bookmark"
                      aria-label="Remove bookmark"
                    >
                      ♥
                    </button>
                  </div>

                  <div className="blog-content">
                    <div className="blog-meta">
                      <span>{blog.date}</span>
                      <span>◷ {blog.readTime}</span>
                    </div>

                    <h3>{blog.title}</h3>

                    <p>{blog.description}</p>

                    <div className="blog-footer">
                      <span>By {blog.author}</span>

                      <Link
                        to={`/blog/${blog.id}`}
                        className="read-more"
                      >
                        Read More →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <footer className="footer">
        <div className="footer-bottom">
          <p>© 2026 The Daily Journal. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
}

export default SavedArticles;
