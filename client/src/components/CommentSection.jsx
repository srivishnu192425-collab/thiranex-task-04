import { useState } from 'react';
import { Check, Edit2, MessageSquare, Send, Trash2, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatRelativeDate, getInitials } from '../utils/format.js';

export function CommentSection({
  postId,
  postAuthorId,
  comments,
  onCommentsChange,
  onOpenAuth,
  onToast,
}) {
  const { user } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [error, setError] = useState('');

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await api.createComment(postId, newComment.trim());
      onCommentsChange([...comments, res.comment]);
      setNewComment('');
      onToast?.('Comment posted.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (comment) => {
    setEditingId(comment.id);
    setEditText(comment.content);
    setError('');
  };

  const handleSaveEdit = async (commentId) => {
    if (!editText.trim()) return;
    setError('');
    try {
      const res = await api.updateComment(commentId, editText.trim());
      onCommentsChange(comments.map((c) => (c.id === commentId ? res.comment : c)));
      setEditingId(null);
      setEditText('');
      onToast?.('Comment updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteComment = async (commentId) => {
    setError('');
    try {
      await api.deleteComment(commentId);
      onCommentsChange(comments.filter((c) => c.id !== commentId));
      onToast?.('Comment deleted.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="comments-section" aria-label="Comments">
      <div className="comments-header">
        <h2 className="comments-title">
          <MessageSquare size={20} />
          <span>Discussion ({comments.length})</span>
        </h2>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {user ? (
        <form onSubmit={handleAddComment} className="comment-composer">
          <div className="composer-header">
            <span
              className="avatar avatar-sm"
              style={{ backgroundColor: user.avatar_color }}
            >
              {getInitials(user.username)}
            </span>
            <span className="composer-label">Commenting as @{user.username}</span>
          </div>
          <textarea
            rows={3}
            maxLength={2000}
            required
            placeholder="Share your thoughts, ask a question, or leave feedback..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <div className="composer-footer">
            <span className="char-hint">{newComment.length}/2000</span>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting || !newComment.trim()}
            >
              <Send size={14} />
              <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="comment-signin-prompt">
          <p>Sign in to join the conversation and leave a comment.</p>
          <div className="prompt-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenAuth('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onOpenAuth('register')}
            >
              Create Account
            </button>
          </div>
        </div>
      )}

      <div className="comment-list">
        {comments.length === 0 ? (
          <p className="comments-empty">No comments yet. Be the first to start the discussion!</p>
        ) : (
          comments.map((comment) => {
            const isAuthor = user?.id === comment.author.id;
            const canDelete = isAuthor || user?.id === postAuthorId;
            const wasEdited = comment.updated_at && comment.updated_at !== comment.created_at;

            return (
              <div key={comment.id} className="comment-card">
                <div className="comment-card-header">
                  <div className="author-inline">
                    <span
                      className="avatar avatar-xs"
                      style={{ backgroundColor: comment.author.avatar_color }}
                    >
                      {getInitials(comment.author.username)}
                    </span>
                    <span className="author-name">@{comment.author.username}</span>
                    {comment.author.id === postAuthorId && (
                      <span className="author-badge">Author</span>
                    )}
                    <span className="comment-time">
                      · {formatRelativeDate(comment.created_at)}
                      {wasEdited ? ' (edited)' : ''}
                    </span>
                  </div>

                  {(isAuthor || canDelete) && editingId !== comment.id && (
                    <div className="comment-actions">
                      {isAuthor && (
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => startEditing(comment)}
                          title="Edit comment"
                          aria-label="Edit comment"
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDeleteComment(comment.id)}
                          title="Delete comment"
                          aria-label="Delete comment"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {editingId === comment.id ? (
                  <div className="comment-edit-box">
                    <textarea
                      rows={3}
                      maxLength={2000}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                    <div className="comment-edit-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => handleSaveEdit(comment.id)}
                        disabled={!editText.trim()}
                      >
                        <Check size={13} />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={13} />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="comment-body">{comment.content}</p>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
