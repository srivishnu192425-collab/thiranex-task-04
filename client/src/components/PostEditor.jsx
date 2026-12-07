import { useState } from 'react';
import { ArrowLeft, Eye, PenLine, Save } from 'lucide-react';
import { estimateReadingTime } from '../utils/format.js';

const PRESET_CATEGORIES = [
  'Engineering',
  'Design',
  'Database',
  'Product',
  'Career',
  'General',
];

export function PostEditor({ initialPost, onSubmit, onCancel }) {
  const isEditing = Boolean(initialPost);
  const [title, setTitle] = useState(initialPost?.title || '');
  const [category, setCategory] = useState(initialPost?.category || 'Engineering');
  const [tags, setTags] = useState(initialPost?.tags?.join(', ') || '');
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt || '');
  const [content, setContent] = useState(initialPost?.content || '');
  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        category: category.trim() || 'General',
        tags,
        excerpt: excerpt.trim(),
        content: content.trim(),
      });
    } catch (err) {
      setError(err.message || 'Could not save post.');
      setSubmitting(false);
    }
  };

  return (
    <div className="container editor-container">
      <div className="editor-top-bar">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          <ArrowLeft size={16} />
          <span>Cancel</span>
        </button>

        <div className="editor-mode-toggle">
          <button
            type="button"
            className={`pill ${!previewMode ? 'active' : ''}`}
            onClick={() => setPreviewMode(false)}
          >
            <PenLine size={14} />
            <span>Write</span>
          </button>
          <button
            type="button"
            className={`pill ${previewMode ? 'active' : ''}`}
            onClick={() => setPreviewMode(true)}
          >
            <Eye size={14} />
            <span>Preview</span>
          </button>
        </div>
      </div>

      <div className="editor-card">
        <h1 className="editor-heading">
          {isEditing ? 'Edit Blog Post' : 'Write a New Blog Post'}
        </h1>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {previewMode ? (
          <div className="preview-pane">
            <span className="category-tag">{category || 'General'}</span>
            <h2 className="article-title">{title || 'Untitled Post'}</h2>
            <p className="preview-meta">
              {wordCount} words · {estimateReadingTime(content)}
            </p>
            <div className="article-body">
              {(content || 'Nothing written yet...').split(/\n\s*\n/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="stack-form">
            <label className="field">
              <span>Post Title</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={180}
                placeholder="Give your story a compelling headline..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Category</span>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {PRESET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Tags (comma-separated)</span>
                <input
                  type="text"
                  placeholder="react, node, sqlite, fullstack"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </label>
            </div>

            <label className="field">
              <span>Short Summary / Excerpt (optional)</span>
              <input
                type="text"
                maxLength={260}
                placeholder="Auto-generated from content if left blank..."
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
              />
            </label>

            <label className="field">
              <div className="field-label-row">
                <span>Article Content</span>
                <span className="char-hint">
                  {wordCount} words · {estimateReadingTime(content)}
                </span>
              </div>
              <textarea
                rows={12}
                required
                minLength={10}
                placeholder="Write your article here. Separate paragraphs with a blank line..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </label>

            <div className="editor-actions">
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Save size={16} />
                <span>
                  {submitting
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Publish Post'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
