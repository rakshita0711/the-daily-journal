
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
  const [menuOpen, setMenuOpen] = useState(false);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("journal-theme") || "light"
  );

  // Theme
  useEffect(() => {
    localStorage.setItem("journal-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((previousTheme) =>
      previousTheme === "light" ? "dark" : "light"
    );
  };

  // Fetch articles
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

  // Remove bookmark
  const removeBookmark = (id) => {
    const updatedIds = savedIds.filter(
      (savedId) => savedId !== String(id)
    );

    setSavedIds(updatedIds);
    localStorage.setItem("savedBlogs", JSON.stringify(updatedIds));
  };

  // Get saved articles
  const savedBlogs = blogs.filter((blog) =>
    savedIds.includes(String(blog.id))
  );

  return (
    <div className={`website ${theme}-theme saved-page`}>

      {/* Navigation */}
      <header className="navbar">
        <Link to="/" className="logo">
          The Daily<span>Journal.</span>
        </Link>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <Link to="/" onClick={() => setMenuOpen(false)}>
            Home
          </Link>

          <Link
            to="/#articles"
            onClick={() => setMenuOpen(false)}
          >
            Latest Articles
          </Link>

          <Link
            to="/#about"
            onClick={() => setMenuOpen(false)}
          >
            About
          </Link>

          <Link
            to="/#newsletter"
            onClick={() => setMenuOpen(false)}
          >
            Contact
          </Link>

          <Link
            to="/articles"
            onClick={() => setMenuOpen(false)}
          >
            All Articles
          </Link>

          <Link
            to="/bookmarks"
            onClick={() => setMenuOpen(false)}
          >
            My Bookmarks ♡
          </Link>
        </nav>

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>

          <Link to="/#newsletter" className="nav-button">
            Subscribe →
          </Link>
        </div>
      </header>

      {/* Saved Articles */}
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

            <Link to="/articles" className="primary-button">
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

      {/* Footer */}
      <footer className="footer">
        <div className="footer-main">

          <div className="footer-brand">
            <Link to="/" className="logo">
              The Daily<span>Journal.</span>
            </Link>

            <p>
              A place for curious minds. Discover stories,
              ideas and inspiration for everyday life.
            </p>
          </div>

          <div className="footer-navigation">
            <h3>Explore</h3>
            <Link to="/">Home</Link>
            <Link to="/#articles">Latest Articles</Link>
            <Link to="/articles">All Articles</Link>
            <Link to="/bookmarks">My Bookmarks</Link>
            <Link to="/#about">About Us</Link>
            <Link to="/#newsletter">Newsletter</Link>
          </div>

          <div className="footer-contact">
            <h3>Stay Connected</h3>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
            </a>

            <a href="mailto:hello@example.com">
              Email Us
            </a>
          </div>

        </div>

        <div className="footer-bottom">
          <p>© 2026 The Daily Journal. All rights reserved.</p>
          <p>Made with care for curious minds.</p>
        </div>
      </footer>

    </div>
  );
}

export default SavedArticles;
