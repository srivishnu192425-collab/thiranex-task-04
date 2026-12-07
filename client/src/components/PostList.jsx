import { ArrowRight, Clock, MessageSquare, PenSquare, Search } from 'lucide-react';
import { estimateReadingTime, formatDate, getInitials } from '../utils/format.js';

export function PostList({
  posts,
  categories,
  loading,
  error,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  isMyPosts,
  user,
  onSelectPost,
  onCreatePost,
  onOpenAuth,
}) {
  const allCategories = ['All', ...categories.filter((c) => c && c !== 'All')];

  return (
    <div className="container main-section">
      {!isMyPosts ? (
        <section className="hero">
          <div className="hero-badge">Full-Stack Editorial Blog</div>
          <h1 className="hero-title">Ideas worth reading, conversations worth joining.</h1>
          <p className="hero-subtitle">
            Publish thoughtful articles, explore perspectives across engineering and design, and
            exchange feedback in the comments.
          </p>
          <div className="hero-actions">
            {user ? (
              <button type="button" className="btn btn-primary" onClick={onCreatePost}>
                <PenSquare size={16} />
                <span>Write a new story</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenAuth('register')}
              >
                <PenSquare size={16} />
                <span>Start writing</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="page-header">
          <div>
            <h1 className="page-title">My Published Posts</h1>
            <p className="page-subtitle">
              Manage, edit, and track reader discussions on your articles.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={onCreatePost}>
            <PenSquare size={16} />
            <span>New Post</span>
          </button>
        </section>
      )}

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            placeholder="Search posts by title, tag, content, or author..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search blog posts"
          />
        </div>

        <div className="category-pills" role="group" aria-label="Filter by category">
          {allCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => onCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="posts-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="post-card skeleton-card">
              <div className="skeleton-line short" />
              <div className="skeleton-line title" />
              <div className="skeleton-line" />
              <div className="skeleton-line" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h3>{isMyPosts ? "You haven't published any posts yet" : 'No matching posts found'}</h3>
          <p>
            {isMyPosts
              ? 'Share your first article with the Inkwell community.'
              : 'Try adjusting your search query or switching categories.'}
          </p>
          {isMyPosts && (
            <button type="button" className="btn btn-primary" onClick={onCreatePost}>
              <PenSquare size={16} />
              <span>Write your first post</span>
            </button>
          )}
        </div>
      ) : (
        <div className="posts-grid">
          {posts.map((post) => (
            <article
              key={post.id}
              className="post-card"
              onClick={() => onSelectPost(post.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPost(post.id);
                }
              }}
              tabIndex={0}
              role="button"
            >
              <div className="post-card-top">
                <span className="category-tag">{post.category}</span>
                <span className="meta-dot">
                  <Clock size={13} />
                  {estimateReadingTime(post.content)}
                </span>
              </div>

              <h2 className="post-card-title">{post.title}</h2>
              <p className="post-card-excerpt">{post.excerpt}</p>

              {post.tags.length > 0 && (
                <div className="tag-list">
                  {post.tags.slice(0, 4).map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="post-card-footer">
                <div className="author-inline">
                  <span
                    className="avatar avatar-xs"
                    style={{ backgroundColor: post.author.avatar_color }}
                  >
                    {getInitials(post.author.username)}
                  </span>
                  <div>
                    <span className="author-name">@{post.author.username}</span>
                    <span className="post-date">{formatDate(post.created_at)}</span>
                  </div>
                </div>

                <div className="card-stats">
                  <span className="comment-count" title="Comments">
                    <MessageSquare size={14} />
                    {post.comment_count}
                  </span>
                  <span className="read-more">
                    Read <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
