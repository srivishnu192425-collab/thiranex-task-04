import { useState } from 'react';
import { ArrowLeft, Calendar, Clock, Edit3, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { estimateReadingTime, formatDate, getInitials } from '../utils/format.js';
import { CommentSection } from './CommentSection.jsx';

export function PostDetail({
  post,
  comments,
  loading,
  error,
  onBack,
  onEdit,
  onDelete,
  onCommentsChange,
  onOpenAuth,
  onToast,
}) {
  const { user } = useAuth();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (loading) {
    return (
      <div className="container reading-container">
        <div className="skeleton-card">
          <div className="skeleton-line short" />
          <div className="skeleton-line title" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container reading-container">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to all posts</span>
        </button>
        <div className="alert alert-error" style={{ marginTop: '1rem' }}>
          {error || 'Post not found.'}
        </div>
      </div>
    );
  }

  const isAuthor = user?.id === post.author.id;
  const paragraphs = post.content.split(/\n\s*\n/).filter(Boolean);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(post.id);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <div className="container reading-container">
      <div className="detail-top-bar">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to stories</span>
        </button>

        {isAuthor && (
          <div className="detail-owner-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onEdit(post)}
            >
              <Edit3 size={15} />
              <span>Edit Post</span>
            </button>
            {!confirmingDelete ? (
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={() => setConfirmingDelete(true)}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            ) : (
              <div className="confirm-inline">
                <span>Delete this post?</span>
                <button
                  type="button"
                  className="btn btn-danger btn-xs"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <article className="article-view">
        <header className="article-header">
          <div className="article-meta-top">
            <span className="category-tag">{post.category}</span>
            <span className="meta-dot">
              <Calendar size={14} />
              {formatDate(post.created_at)}
            </span>
            <span className="meta-dot">
              <Clock size={14} />
              {estimateReadingTime(post.content)}
            </span>
          </div>

          <h1 className="article-title">{post.title}</h1>

          <div className="article-author-box">
            <span
              className="avatar avatar-md"
              style={{ backgroundColor: post.author.avatar_color }}
            >
              {getInitials(post.author.username)}
            </span>
            <div>
              <div className="article-author-name">@{post.author.username}</div>
              {post.author.bio && <p className="article-author-bio">{post.author.bio}</p>}
            </div>
          </div>
        </header>

        <div className="article-body">
          {paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {post.tags.length > 0 && (
          <div className="article-tags">
            {post.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </article>

      <CommentSection
        postId={post.id}
        postAuthorId={post.author.id}
        comments={comments}
        onCommentsChange={onCommentsChange}
        onOpenAuth={onOpenAuth}
        onToast={onToast}
      />
    </div>
  );
}
