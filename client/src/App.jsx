import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client.js';
import { AuthModal } from './components/AuthModal.jsx';
import { Navbar } from './components/Navbar.jsx';
import { PostDetail } from './components/PostDetail.jsx';
import { PostEditor } from './components/PostEditor.jsx';
import { PostList } from './components/PostList.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';

function BlogApp() {
  const { user } = useAuth();

  const [view, setView] = useState('feed'); // 'feed' | 'my-posts' | 'detail' | 'create' | 'edit'
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [activePostId, setActivePostId] = useState(null);
  const [activePost, setActivePost] = useState(null);
  const [activeComments, setActiveComments] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [authModalMode, setAuthModalMode] = useState(null); // 'login' | 'register' | null
  const [toast, setToast] = useState('');

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchPosts = useCallback(async () => {
    setListLoading(true);
    setListError('');
    try {
      const res = await api.listPosts({
        q: searchQuery,
        category: selectedCategory,
        authorId: view === 'my-posts' && user ? user.id : '',
      });
      setPosts(res.posts);
      setCategories(res.categories);
    } catch (err) {
      setListError(err.message || 'Failed to load posts.');
    } finally {
      setListLoading(false);
    }
  }, [searchQuery, selectedCategory, view, user]);

  useEffect(() => {
    if (view === 'feed' || view === 'my-posts') {
      fetchPosts();
    }
  }, [view, fetchPosts]);

  useEffect(() => {
    if (!user && (view === 'my-posts' || view === 'create' || view === 'edit')) {
      setView('feed');
    }
  }, [user, view]);

  const openPostDetail = async (postId) => {
    setActivePostId(postId);
    setView('detail');
    setDetailLoading(true);
    setDetailError('');
    try {
      const res = await api.getPost(postId);
      setActivePost(res.post);
      setActiveComments(res.comments);
    } catch (err) {
      setDetailError(err.message || 'Could not load post.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleNavigate = (nextView) => {
    if ((nextView === 'create' || nextView === 'my-posts') && !user) {
      setAuthModalMode('login');
      return;
    }
    setView(nextView);
    if (nextView === 'feed' || nextView === 'my-posts') {
      setActivePost(null);
      setActivePostId(null);
    }
  };

  const handleCreatePost = async (payload) => {
    const res = await api.createPost(payload);
    showToast('Post published!');
    await openPostDetail(res.post.id);
  };

  const handleUpdatePost = async (payload) => {
    const res = await api.updatePost(activePost.id, payload);
    setActivePost(res.post);
    showToast('Post updated!');
    setView('detail');
  };

  const handleDeletePost = async (postId) => {
    await api.deletePost(postId);
    showToast('Post deleted.');
    setActivePost(null);
    setActivePostId(null);
    setView('feed');
  };

  return (
    <div className="app-shell">
      <Navbar
        activeView={view}
        onNavigate={handleNavigate}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      <main className="app-main">
        {(view === 'feed' || view === 'my-posts') && (
          <PostList
            posts={posts}
            categories={categories}
            loading={listLoading}
            error={listError}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            isMyPosts={view === 'my-posts'}
            user={user}
            onSelectPost={openPostDetail}
            onCreatePost={() => handleNavigate('create')}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {view === 'detail' && (
          <PostDetail
            post={activePost}
            comments={activeComments}
            loading={detailLoading}
            error={detailError}
            onBack={() => handleNavigate('feed')}
            onEdit={() => setView('edit')}
            onDelete={handleDeletePost}
            onCommentsChange={(nextComments) => {
              setActiveComments(nextComments);
              setActivePost((prev) =>
                prev ? { ...prev, comment_count: nextComments.length } : prev
              );
            }}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onToast={showToast}
          />
        )}

        {view === 'create' && (
          <PostEditor
            onSubmit={handleCreatePost}
            onCancel={() => handleNavigate('feed')}
          />
        )}

        {view === 'edit' && activePost && (
          <PostEditor
            initialPost={activePost}
            onSubmit={handleUpdatePost}
            onCancel={() => openPostDetail(activePostId)}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>Inkwell Blog Platform · Built with React, Express &amp; SQLite</span>
          <span>RESTful API + JWT Auth + Interactive Comments</span>
        </div>
      </footer>

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSuccess={showToast}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BlogApp />
    </AuthProvider>
  );
}
