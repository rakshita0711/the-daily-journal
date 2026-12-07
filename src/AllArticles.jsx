
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./App.css";

function AllArticles() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [theme] = useState(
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
          <span className="eyebrow">EXPLORE OUR STORIES</span>
          <h2>All Articles</h2>
          <p>Discover every story in The Daily Journal.</p>
        </div>

        {loading ? (
          <p>Loading articles...</p>
        ) : blogs.length === 0 ? (
          <div className="no-results">
            <h3>No articles available</h3>
            <p>Please check back later.</p>
          </div>
        ) : (
          <>
            <p className="pagination-info">
              Showing {blogs.length} article(s).
            </p>

            <div className="blog-grid">
              {blogs.map((blog) => (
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

export default AllArticles;
