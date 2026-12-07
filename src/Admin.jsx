import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API_URL = "https://the-daily-journal-6xrc.onrender.com/api/blogs";

function Admin() {
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Search and filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortOrder, setSortOrder] = useState("newest");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [newBlog, setNewBlog] = useState({
    title: "",
    category: "Lifestyle",
    author: "",
    image: "",
    description: "",
    content: "",
    status: "published",
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 5;

  // Category-wise article count
  const categoryCounts = posts.reduce((counts, post) => {
    const category = post.category || "Uncategorized";

    counts[category] = (counts[category] || 0) + 1;

    return counts;
  }, {});

  // Filter and sort articles
  const filteredPosts = posts
    .filter((post) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (post.title || "").toLowerCase().includes(search) ||
        (post.category || "").toLowerCase().includes(search) ||
        (post.author || "").toLowerCase().includes(search);

      const matchesCategory =
        selectedCategory === "All" ||
        post.category === selectedCategory;

      const matchesStatus =
        selectedStatus === "All" ||
        (post.status || "published") === selectedStatus;

      return matchesSearch && matchesCategory && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortOrder) {
        case "oldest":
          return (
            new Date(a.createdAt || a.date || 0) -
            new Date(b.createdAt || b.date || 0)
          );

        case "az":
          return (a.title || "").localeCompare(b.title || "");

        case "za":
          return (b.title || "").localeCompare(a.title || "");

        case "newest":
        default:
          return (
            new Date(b.createdAt || b.date || 0) -
            new Date(a.createdAt || a.date || 0)
          );
      }
    });

  // Pagination calculations
  const totalPages = Math.ceil(
    filteredPosts.length / postsPerPage
  );

  const startIndex = (currentPage - 1) * postsPerPage;

  const paginatedPosts = filteredPosts.slice(
    startIndex,
    startIndex + postsPerPage
  );

  // Adjust current page if posts are deleted or filtered
  useEffect(() => {
    if (currentPage > Math.max(totalPages, 1)) {
      setCurrentPage(Math.max(totalPages, 1));
    }
  }, [currentPage, totalPages]);

  // Handle expired or invalid login
  const handleUnauthorized = () => {
    sessionStorage.removeItem("adminToken");
    navigate("/login");
  };

  // Fetch blogs from MongoDB
  const fetchPosts = async () => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        "https://the-daily-journal-6xrc.onrender.com/api/admin/blogs",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to fetch blogs.");
      }

      const data = await response.json();
      setPosts(data);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      alert("Unable to load blogs. Please check your backend server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("adminToken");
    navigate("/login");
  };

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setNewBlog((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle image upload
  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Please select an image smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setNewBlog((prev) => ({
        ...prev,
        image: reader.result,
      }));
    };

    reader.readAsDataURL(file);
  };

  // Reset form
  const resetForm = () => {
    setNewBlog({
      title: "",
      category: "Lifestyle",
      author: "",
      image: "",
      description: "",
      content: "",
      status: "published",
    });

    setEditingId(null);
    setShowForm(false);
  };

  // Add new blog
  const handleAddBlog = async (e) => {
    e.preventDefault();

    const confirmMessage =
      newBlog.status === "draft"
        ? "Are you sure you want to save this blog as a draft?"
        : "Are you sure you want to publish this blog?";

    if (!window.confirm(confirmMessage)) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newBlog),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to add blog.");
      }

      setPosts((prev) => [data, ...prev]);
      setCurrentPage(1);

      const savedStatus = newBlog.status;

      resetForm();

      alert(
        savedStatus === "draft"
          ? "Blog saved as draft!"
          : "Blog published successfully!"
      );
    } catch (error) {
      console.error("Add blog error:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Load blog for editing
  const handleEditBlog = (post) => {
    setNewBlog({
      title: post.title || "",
      category: post.category || "Lifestyle",
      author: post.author || "",
      image: post.image || "",
      description: post.description || "",
      content: post.content || "",
      status: post.status || "published",
    });

    setEditingId(post.id);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Update existing blog
  const handleUpdateBlog = async (e) => {
    e.preventDefault();

    const confirmMessage =
      newBlog.status === "draft"
        ? "Are you sure you want to save this blog as a draft?"
        : "Are you sure you want to publish this blog?";

    if (!window.confirm(confirmMessage)) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      handleUnauthorized();
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/${editingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newBlog),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update blog.");
      }

      setPosts((prev) =>
        prev.map((post) =>
          post.id === editingId ? data : post
        )
      );

      const savedStatus = newBlog.status;

      resetForm();

      alert(
        savedStatus === "draft"
          ? "Blog saved as draft!"
          : "Blog published successfully!"
      );
    } catch (error) {
      console.error("Update blog error:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete blog
  const deletePost = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this blog?"
    );

    if (!confirmDelete) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      handleUnauthorized();
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete blog.");
      }

      setPosts((prev) =>
        prev.filter((post) => post.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }

      alert("Blog deleted successfully!");
    } catch (error) {
      console.error("Delete blog error:", error);
      alert(error.message);
    }
  };

  return (
    <div className="admin-page">

      {/* Navbar */}
      <nav className="admin-navbar">
        <h2>The Daily Journal</h2>

        <div className="admin-nav-actions">
          <Link to="/">View Website →</Link>

          <button
            onClick={handleLogout}
            className="logout-btn"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="admin-container">

        {/* Dashboard Heading */}
        <div className="admin-heading">
          <div>
            <p className="section-label">
              CONTENT MANAGEMENT
            </p>

            <h1>Admin Dashboard</h1>

            <p>Manage your blog articles here.</p>
          </div>

          <span className="admin-count">
            {posts.length} Articles
          </span>
        </div>

        {/* Statistics */}
        <div className="admin-stats">

  <div className="admin-stat-card">
    <p>Total Articles</p>
    <h2>{posts.length}</h2>
  </div>

  <div className="admin-stat-card">
    <p>Published Articles</p>
    <h2>
      {posts.filter(
        (post) => (post.status || "published") === "published"
      ).length}
    </h2>
  </div>

  <div className="admin-stat-card">
    <p>Draft Articles</p>
    <h2>
      {posts.filter(
        (post) => post.status === "draft"
      ).length}
    </h2>
  </div>

  <div className="admin-stat-card">
    <p>Total Categories</p>
    <h2>
      {new Set(posts.map((post) => post.category)).size}
    </h2>
  </div>

</div>

        {/* Category-wise Article Count */}
        <div className="admin-category-stats">
          <h2>Articles by Category</h2>

          <div className="category-count-list">
            {Object.entries(categoryCounts).length > 0 ? (
              Object.entries(categoryCounts).map(([category, count]) => (
                <div className="category-count-card" key={category}>
                  <h3>{category}</h3>
                  <p>
                    {count} {count === 1 ? "Article" : "Articles"}
                  </p>
                </div>
              ))
            ) : (
              <p>No categories available.</p>
            )}
          </div>
        </div>

        {/* Manage Articles */}
        <div className="admin-add-section">
          <h2>Manage Articles</h2>

          <button
            className="admin-add-btn"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setShowForm(true);
              }
            }}
          >
            {showForm ? "Close Form" : "+ Add New Blog"}
          </button>
        </div>

        {/* Add / Edit Form */}
        {showForm && (
          <div className="admin-form-section">

            <h2>
              {editingId ? "Edit Blog" : "Create New Blog"}
            </h2>

            <form
              onSubmit={
                editingId
                  ? handleUpdateBlog
                  : handleAddBlog
              }
            >

              <label>Blog Title</label>
              <input
                type="text"
                name="title"
                placeholder="Enter blog title"
                value={newBlog.title}
                onChange={handleChange}
                required
              />

              <label>Category</label>
              <select
                name="category"
                value={newBlog.category}
                onChange={handleChange}
              >
                <option value="Lifestyle">Lifestyle</option>
                <option value="Travel">Travel</option>
                <option value="Technology">Technology</option>
                <option value="Food">Food</option>
                <option value="Health">Health</option>
                <option value="Business">Business</option>
              </select>

              {/* Article Status for adding/editing */}
              <label>Article Status</label>
              <select
                name="status"
                value={newBlog.status}
                onChange={handleChange}
              >
                <option value="draft">Save as Draft</option>
                <option value="published">Publish</option>
              </select>

              <label>Author Name</label>
              <input
                type="text"
                name="author"
                placeholder="Enter author name"
                value={newBlog.author}
                onChange={handleChange}
                required
              />

              <label>Image URL (Optional)</label>
              <input
                type="url"
                name="image"
                placeholder="Paste image URL"
                value={
                  newBlog.image.startsWith("data:")
                    ? ""
                    : newBlog.image
                }
                onChange={handleChange}
              />

              <p className="image-or-text">OR</p>

              <label>Upload Image From Computer</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
              />

              {newBlog.image && (
                <div className="admin-image-preview">
                  <p>Image Preview</p>

                  <img
                    src={newBlog.image}
                    alt="Blog preview"
                  />

                  <button
                    type="button"
                    className="admin-remove-image"
                    onClick={() =>
                      setNewBlog((prev) => ({
                        ...prev,
                        image: "",
                      }))
                    }
                  >
                    Remove Image
                  </button>
                </div>
              )}

              <label>Short Description</label>
              <textarea
                name="description"
                placeholder="Write a short description"
                value={newBlog.description}
                onChange={handleChange}
                rows="3"
                required
              />

              <label>Full Blog Content</label>
              <textarea
                name="content"
                placeholder="Write your complete blog article"
                value={newBlog.content}
                onChange={handleChange}
                rows="8"
                required
              />

              <div className="admin-form-buttons">

                <button
                  type="submit"
                  className="admin-submit-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : newBlog.status === "draft"
                    ? "Save as Draft"
                    : editingId
                    ? "Update Blog"
                    : "Publish Blog"}
                </button>

                <button
                  type="button"
                  className="admin-cancel-btn"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>

              </div>
            </form>
          </div>
        )}

        {/* All Blog Posts */}
        <div className="admin-table-section">

          <h2>All Blog Posts</h2>

          {/* Search, Category, Status and Sorting */}
          <div className="admin-filter-row">

            {/* Search */}
            <input
              type="text"
              className="admin-search"
              placeholder="Search by title, category or author..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />

            {/* Category Filter */}
            <select
              className="admin-category-filter"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Categories</option>
              <option value="Lifestyle">Lifestyle</option>
              <option value="Travel">Travel</option>
              <option value="Technology">Technology</option>
              <option value="Food">Food</option>
              <option value="Health">Health</option>
              <option value="Business">Business</option>
            </select>

            {/* Status Filter */}
            <select
              className="admin-status-filter"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>

            {/* Sorting */}
            <select
              className="admin-sort-filter"
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="az">Title A–Z</option>
              <option value="za">Title Z–A</option>
            </select>

            <button
  type="button"
  className="admin-clear-filters"
  onClick={() => {
    setSearchTerm("");
    setSelectedCategory("All");
    setSelectedStatus("All");
    setSortOrder("newest");
    setCurrentPage(1);
  }}
>
  Clear Filters
</button>

          </div>

          {loading ? (
            <p>Loading blogs...</p>
          ) : posts.length === 0 ? (
            <p>No blog posts available.</p>
          ) : filteredPosts.length === 0 ? (
            <p>No matching articles found. Try another search or filter.</p>
          ) : (
            <>
              <div className="admin-post-list">

                {paginatedPosts.map((post) => (
                  <div className="admin-post" key={post.id}>

                    <div className="admin-post-info">
                      <h3>{post.title}</h3>

                      <p>
                        {post.category} · {post.date}

                        <span
                          className={`admin-status-badge ${
                            post.status === "draft"
                              ? "draft"
                              : "published"
                          }`}
                        >
                          {post.status === "draft"
                            ? "Draft"
                            : "Published"}
                        </span>
                      </p>
                    </div>

                    <div className="admin-actions">

                      <button
                        className="admin-edit"
                        onClick={() => handleEditBlog(post)}
                      >
                        Edit
                      </button>
                      <button
  className="admin-preview"
  onClick={() =>
    window.open(`/blog/${post.id}`, "_blank")
  }
>
  Preview
</button>

                      {post.status !== "draft" && (
                        <Link
                          to={`/blog/${post.id}`}
                          className="admin-view"
                        >
                          View
                        </Link>
                      )}

                      <button
                        onClick={() => deletePost(post.id)}
                        className="admin-delete"
                      >
                        Delete
                      </button>

                    </div>
                  </div>
                ))}

              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="admin-pagination">

                  <button
                    type="button"
                    className="admin-page-btn"
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>

                  <span className="admin-page-info">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    className="admin-page-btn"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(prev + 1, totalPages)
                      )
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>

                </div>
              )}

              <p className="admin-pagination-count">
                Showing {startIndex + 1}–
                {Math.min(
                  startIndex + postsPerPage,
                  filteredPosts.length
                )}
                {" "}of {filteredPosts.length} articles
              </p>
            </>
          )}

        </div>

      </div>
    </div>
  );
}

export default Admin;