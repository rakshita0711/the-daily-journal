
import { useState, useEffect } from "react";
import { categories } from "./data/blogs";
import "./App.css";
import { Link } from "react-router-dom";

function App() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [selectedBlog, setSelectedBlog] = useState(null);

  // Theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem("journal-theme") || "light"
  );

  useEffect(() => {
    localStorage.setItem("journal-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((previousTheme) =>
      previousTheme === "light" ? "dark" : "light"
    );
  };

  // Pagination and sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState("newest");
  const blogsPerPage = 6;

  const [allBlogs, setAllBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch blogs from MongoDB through backend API
  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const response = await fetch(
          "https://the-daily-journal-6xrc.onrender.com/api/blogs"
        );

        if (!response.ok) {
          throw new Error("Unable to fetch blogs.");
        }

        const data = await response.json();
        setAllBlogs(data);
      } catch (error) {
        console.error("Error fetching blogs:", error);
        setError("Unable to load articles. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  // Search and category filters
  const filteredBlogs = allBlogs.filter((blog) => {
    const matchesCategory =
      activeCategory === "All" ||
      blog.category === activeCategory;

    const matchesSearch =
      blog.title.toLowerCase().includes(search.toLowerCase()) ||
      (blog.description || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Sort articles
  const sortedBlogs = [...filteredBlogs].sort((a, b) => {
    if (sortOrder === "az") {
      return a.title.localeCompare(b.title);
    }

    if (sortOrder === "za") {
      return b.title.localeCompare(a.title);
    }

    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();

    return sortOrder === "oldest"
      ? dateA - dateB
      : dateB - dateA;
  });

  // Pagination calculations
  const totalPages = Math.ceil(
    sortedBlogs.length / blogsPerPage
  );

  const startIndex = (currentPage - 1) * blogsPerPage;

  const currentBlogs = sortedBlogs.slice(
    startIndex,
    startIndex + blogsPerPage
  );

  // Newsletter
  const handleSubscribe = (e) => {
    e.preventDefault();

    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  // Change page
  const handlePageChange = (page) => {
    setCurrentPage(page);

    document.getElementById("articles")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className={`website ${theme}-theme`}>

      {/* Navigation */}
      <header className="navbar">
        <a href="#home" className="logo">
          The Daily<span>Journal.</span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          <a href="#articles" onClick={() => setMenuOpen(false)}>Articles</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#newsletter" onClick={() => setMenuOpen(false)}>Contact</a>
        </nav>

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>

          <a href="#newsletter" className="nav-button">
            Subscribe →
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="hero" id="home">
        <div className="hero-content">
          <span className="eyebrow">STORIES THAT INSPIRE</span>

          <h1>
            Ideas, Stories &
            <span> Inspiration.</span>
          </h1>

          <p>
            A place for curious minds. Explore stories about
            lifestyle, travel, wellness, technology and
            everything that makes life interesting.
          </p>

          <a href="#articles" className="primary-button">
            Explore Articles →
          </a>
        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=1000"
            alt="Beautiful library"
          />

          <div className="image-label">
            <span>THE ART OF READING</span>
            <p>Discover something new every day.</p>
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="articles-section" id="articles">
        <div className="section-heading">
          <span className="eyebrow">OUR LATEST STORIES</span>
          <h2>Explore Our Articles</h2>
          <p>Fresh perspectives and stories worth reading.</p>
        </div>

        {/* Search */}
        <div className="search-box">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search articles..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Sort */}
        <div className="sort-box">
          <label htmlFor="sort-articles">Sort by:</label>

          <select
            id="sort-articles"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setCurrentPage(1);
            }}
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
              onClick={() => {
                setActiveCategory(category);
                setCurrentPage(1);
              }}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Blog Cards */}
        <div className="blog-grid">
          {loading ? (
            <p>Loading articles...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            currentBlogs.map((blog) => (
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
            ))
          )}
        </div>

        {/* No Results */}
        {!loading && !error && filteredBlogs.length === 0 && (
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
              Clear Filters
            </button>
          </div>
        )}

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

        {/* Pagination Info */}
        {!loading && !error && sortedBlogs.length > 0 && (
          <p className="pagination-info">
            Showing {startIndex + 1}–
            {Math.min(startIndex + blogsPerPage, sortedBlogs.length)}
            {" "}of {sortedBlogs.length} articles
          </p>
        )}
      </section>

      {/* About */}
      <section className="about-section" id="about">
        <div className="about-image">
          <img
            src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=85"
            alt="Beautiful library filled with books"
          />
        </div>

        <div className="about-content">
          <span className="eyebrow">A LITTLE ABOUT US</span>

          <h2>Stories bring us closer.</h2>

          <p>
            The Daily Journal is a creative space for sharing ideas,
            discovering new perspectives and celebrating everyday life.
            We believe every story has the power to inspire someone.
          </p>
        </div>
      </section>

      {/* Newsletter */}
      <section className="newsletter" id="newsletter">
        <div className="newsletter-icon">✉</div>

        <span className="eyebrow">STAY INSPIRED</span>

        <h2>Get Stories in Your Inbox</h2>

        <p>
          Subscribe to our newsletter and never miss a story.
        </p>

        {subscribed ? (
          <div className="success-message">
            Thank you for subscribing!
          </div>
        ) : (
          <form onSubmit={handleSubscribe}>
            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button type="submit">
              Subscribe →
            </button>
          </form>
        )}
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-main">

          <div className="footer-brand">
            <a href="#home" className="logo">
              The Daily<span>Journal.</span>
            </a>

            <p>
              A place for curious minds. Discover stories,
              ideas and inspiration for everyday life.
            </p>
          </div>

          <div className="footer-navigation">
            <h3>Explore</h3>
            <a href="#home">Home</a>
            <a href="#articles">Articles</a>
            <a href="#about">About Us</a>
            <a href="#newsletter">Newsletter</a>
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

      {/* Article Detail Modal */}
      {selectedBlog && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedBlog(null)}
        >
          <div
            className="article-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedBlog(null)}
              aria-label="Close article"
            >
              ✕
            </button>

            <img
              src={selectedBlog.image}
              alt={selectedBlog.title}
            />

            <span className="eyebrow">
              {selectedBlog.category}
            </span>

            <h2 id="modal-title">{selectedBlog.title}</h2>

            <p className="modal-meta">
              By {selectedBlog.author} · {selectedBlog.date}
            </p>

            <p>{selectedBlog.content}</p>

            <button
              className="primary-button"
              onClick={() => setSelectedBlog(null)}
            >
              ← Back to Articles
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
