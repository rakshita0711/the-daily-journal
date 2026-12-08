
import { useState, useEffect } from "react";
import { categories } from "./data/blogs";
import { Link } from "react-router-dom";
import "./App.css";

function AllArticles() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);

  const articlesPerPage = 6;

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

  // Bookmarks
  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("savedBlogs")) || [];
    } catch {
      return [];
    }
  });

  // Fetch all articles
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
      } catch (err) {
        console.error(err);
        setError("Unable to load articles. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  // Update bookmarks
  const toggleBookmark = (id) => {
    const blogId = String(id);

    setSavedIds((previousIds) => {
      const updatedIds = previousIds.includes(blogId)
        ? previousIds.filter((savedId) => savedId !== blogId)
        : [...previousIds, blogId];

      localStorage.setItem("savedBlogs", JSON.stringify(updatedIds));

      return updatedIds;
    });
  };

  // Search and category filtering
  const filteredBlogs = blogs.filter((blog) => {
    const matchesSearch =
      (blog.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (blog.description || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      blog.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  // Sorting
  const sortedBlogs = [...filteredBlogs].sort((a, b) => {
    if (sortOrder === "az") {
      return (a.title || "").localeCompare(b.title || "");
    }

    if (sortOrder === "za") {
      return (b.title || "").localeCompare(a.title || "");
    }

    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();

    return sortOrder === "oldest"
      ? dateA - dateB
      : dateB - dateA;
  });

  // Pagination
  const totalPages = Math.ceil(
    sortedBlogs.length / articlesPerPage
  );

  const startIndex = (currentPage - 1) * articlesPerPage;

  const currentBlogs = sortedBlogs.slice(
    startIndex,
    startIndex + articlesPerPage
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Reset pagination when filters change
  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleCategory = (category) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  const handleSort = (value) => {
    setSortOrder(value);
    setCurrentPage(1);
  };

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

      {/* Articles Section */}
      <section className="articles-section">

        <div className="section-heading">
          <span className="eyebrow">EXPLORE OUR STORIES</span>
          <h2>All Articles</h2>
          <p>Discover every story in The Daily Journal.</p>
        </div>

        {/* Search */}
        <div className="search-box">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search articles..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        {/* Sort */}
        <div className="sort-box">
          <label htmlFor="sort-all-articles">Sort by:</label>

          <select
            id="sort-all-articles"
            value={sortOrder}
            onChange={(e) => handleSort(e.target.value)}
          >
            <option value="newest">Newest to Oldest</option>
            <option value="oldest">Oldest to Newest</option>
            <option value="az">Title: A–Z</option>
            <option value="za">Title: Z–A</option>
          </select>
        </div>

        {/* Categories */}
        <div className="categories">
          {categories.map((category) => (
            <button
              key={category}
              className={
                activeCategory === category
                  ? "category active"
                  : "category"
              }
              onClick={() => handleCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Article Count */}
        {!loading && !error && (
          <p className="pagination-info">
            Showing {sortedBlogs.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + articlesPerPage, sortedBlogs.length)}
            {" "}of {sortedBlogs.length} articles
          </p>
        )}

        {/* Article Cards */}
        <div className="blog-grid">

          {loading ? (
            <p>Loading articles...</p>
          ) : error ? (
            <p>{error}</p>
          ) : sortedBlogs.length === 0 ? (
            <div className="no-results">
              <h3>No articles found</h3>
              <p>Try another search or category.</p>

              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                  setCurrentPage(1);
                }}
              >
                View All Articles
              </button>
            </div>
          ) : (
            currentBlogs.map((blog) => {
              const isSaved = savedIds.includes(String(blog.id));

              return (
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
                      className={`bookmark-btn ${isSaved ? "saved" : ""}`}
                      onClick={() => toggleBookmark(blog.id)}
                      aria-label={
                        isSaved ? "Remove bookmark" : "Save article"
                      }
                      title={
                        isSaved ? "Remove bookmark" : "Save article"
                      }
                    >
                      {isSaved ? "♥" : "♡"}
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
              );
            })
          )}

        </div>

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="pagination">

            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              ← Previous
            </button>

            <div className="pagination-numbers">
              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  key={page}
                  className={
                    currentPage === page
                      ? "page-number active"
                      : "page-number"
                  }
                  onClick={() => handlePageChange(page)}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              className="pagination-btn"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Next →
            </button>

          </div>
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

export default AllArticles;
