import React, { useEffect, useState } from "react";
import { api, getToken } from "./api";
import "./style.css";

const blankForm = { title: '', content: '', categoryId: '', tagIds: [] };

export default function App() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('posts_user') || 'null'); } catch { return null; }
  });
  const [mode, setMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState(null);
  const [comment, setComment] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function message(text) { setNotice(text); setTimeout(() => setNotice(''), 3000); }

  async function loadOptions() {
    try {
      const [c, t] = await Promise.all([api('/categories'), api('/tags')]);
      setCategories(c); setTags(t);
    } catch (e) { setError(e.message); }
  }

  async function loadPosts() {
    setLoading(true); setError('');
    try {
      const q = new URLSearchParams({ page: String(page) });
      if (search.trim()) q.set('search', search.trim());
      if (categoryFilter) q.set('categoryId', categoryFilter);
      const data = await api(`/posts?${q}`);
      setPosts(data.posts); setTotalPages(Math.max(1, data.totalPages));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function loadDetail(id) {
    setError('');
    try { setSelected(await api(`/posts/${id}`)); }
    catch (e) { setError(e.message); }
  }

  useEffect(() => { loadOptions(); }, []);
  useEffect(() => { loadPosts(); }, [page, search, categoryFilter]);
  useEffect(() => { if (selected?.id) loadDetail(selected.id); }, []);

  async function submitAuth(e) {
    e.preventDefault(); setError('');
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const data = await api(endpoint, { method: 'POST', body: JSON.stringify(authForm) });
      localStorage.setItem('posts_token', data.token);
      localStorage.setItem('posts_user', JSON.stringify(data.user));
      setToken(data.token); setUser(data.user); setAuthForm({ name: '', email: '', password: '' });
      message(`Welcome, ${data.user.name}!`);
    } catch (e) { setError(e.message); }
  }

  function logout() {
    localStorage.removeItem('posts_token'); localStorage.removeItem('posts_user');
    setToken(null); setUser(null); setSelected(null); setShowForm(false); message('Logged out');
  }

  function openCreate() {
    setEditingId(null); setForm(blankForm); setShowForm(true); setSelected(null);
  }

  function openEdit(post) {
    setEditingId(post.id);
    setForm({ title: post.title, content: post.content, categoryId: post.category?.id || '', tagIds: post.tags.map(t => t.id) });
    setShowForm(true); setSelected(null);
  }

  async function savePost(e) {
    e.preventDefault(); setError('');
    try {
      const payload = { ...form, categoryId: form.categoryId || null, tagIds: form.tagIds };
      const result = await api(editingId ? `/posts/${editingId}` : '/posts', {
        method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload)
      });
      setShowForm(false); setForm(blankForm); setEditingId(null);
      await loadPosts(); setSelected(result); message(editingId ? 'Post updated' : 'Post created');
    } catch (e) { setError(e.message); }
  }

  async function deletePost(id) {
    if (!window.confirm('Delete this post permanently?')) return;
    try { await api(`/posts/${id}`, { method: 'DELETE' }); setSelected(null); await loadPosts(); message('Post deleted'); }
    catch (e) { setError(e.message); }
  }

  async function addComment(e) {
    e.preventDefault();
    try {
      await api(`/posts/${selected.id}/comments`, { method: 'POST', body: JSON.stringify({ content: comment }) });
      setComment(''); await loadDetail(selected.id); await loadPosts(); message('Comment added');
    } catch (e) { setError(e.message); }
  }

  async function deleteComment(commentId) {
    try {
      await api(`/posts/${selected.id}/comments/${commentId}`, { method: 'DELETE' });
      await loadDetail(selected.id); await loadPosts(); message('Comment deleted');
    } catch (e) { setError(e.message); }
  }

  function toggleTag(id) {
    setForm(current => ({ ...current, tagIds: current.tagIds.includes(id) ? current.tagIds.filter(x => x !== id) : [...current.tagIds, id] }));
  }

  if (!token || !user) {
    return <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark">P</div><p className="eyebrow">YOUR WRITING SPACE</p>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <p className="muted">Sign in to explore and share posts.</p>
        {error && <div className="alert">{error}</div>}
        <form onSubmit={submitAuth} className="stack">
          {mode === 'register' && <label>Full name<input required value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} placeholder="Your name" /></label>}
          <label>Email address<input required type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input required minLength="6" type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} placeholder="At least 6 characters" /></label>
          <button className="primary full">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <p className="switch">{mode === 'login' ? "New here?" : 'Already have an account?'} <button className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
      </section>
    </main>;
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => { setSelected(null); setShowForm(false); }}> <span className="brand-mark small">PV</span> PostsHub</button>
      <div className="top-actions"><span className="user-pill">{user.name}</span><button className="ghost" onClick={logout}>Log out</button></div>
    </header>
    <main className="container">
      <section className="hero">
        <div><p className="eyebrow">COMMUNITY JOURNAL</p><h1>Ideas worth sharing.</h1><p className="muted">Discover stories, learn something new, and join the conversation.</p></div>
        <button className="primary" onClick={openCreate}>＋ Write a post</button>
      </section>
      {notice && <div className="success">{notice}</div>}
      {error && <div className="alert">{error}<button onClick={() => setError('')}>×</button></div>}

      {showForm ? <section className="panel form-panel">
        <div className="section-heading"><div><p className="eyebrow">{editingId ? 'UPDATE STORY' : 'NEW STORY'}</p><h2>{editingId ? 'Edit post' : 'Create a post'}</h2></div><button className="ghost" onClick={() => setShowForm(false)}>Cancel</button></div>
        <form className="stack" onSubmit={savePost}>
          <label>Post title<input required maxLength="200" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Give your post a clear title" /></label>
          <label>Content<textarea required rows="7" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Write your thoughts..." /></label>
          <label>Category<select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })}><option value="">No category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <fieldset><legend>Tags</legend><div className="tag-picker">{tags.map(t => <label className="check-tag" key={t.id}><input type="checkbox" checked={form.tagIds.includes(t.id)} onChange={() => toggleTag(t.id)} />{t.name}</label>)}</div></fieldset>
          <div><button className="primary">{editingId ? 'Save changes' : 'Publish post'}</button></div>
        </form>
      </section> : selected ? <section className="panel detail-panel">
        <button className="back-link" onClick={() => setSelected(null)}>← Back to all posts</button>
        <div className="detail-meta"><span>{selected.category?.name || 'Uncategorized'}</span><span>·</span><span>{new Date(selected.createdAt).toLocaleDateString()}</span></div>
        <h1 className="detail-title">{selected.title}</h1>
        <p className="byline">Written by <strong>{selected.author.name}</strong></p>
        <div className="tag-row">{selected.tags.map(t => <span className="tag" key={t.id}>{t.name}</span>)}</div>
        <p className="post-content">{selected.content}</p>
        {selected.author.id === user.id && <div className="owner-actions"><button className="secondary" onClick={() => openEdit(selected)}>Edit post</button><button className="danger" onClick={() => deletePost(selected.id)}>Delete post</button></div>}
        <hr /><h2>Comments ({selected.comments.length})</h2>
        {token && <form className="comment-form" onSubmit={addComment}><input required value={comment} onChange={e => setComment(e.target.value)} placeholder="Add to the conversation..." /><button className="primary">Comment</button></form>}
        <div className="comments">{selected.comments.length === 0 ? <p className="muted">No comments yet. Start the conversation.</p> : selected.comments.map(c => <article className="comment" key={c.id}><div className="comment-avatar">{c.author.name[0]?.toUpperCase()}</div><div className="comment-body"><div className="comment-head"><strong>{c.author.name}</strong><span>{new Date(c.createdAt).toLocaleString()}</span></div><p>{c.content}</p>{c.author.id === user.id && <button className="link danger-text" onClick={() => deleteComment(c.id)}>Delete comment</button>}</div></article>)}</div>
      </section> : <>
        <section className="filters">
          <div className="search-wrap"><span>⌕</span><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search posts by title..." /></div>
          <select value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}><option value="">All categories</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </section>
        <div className="list-heading"><div><p className="eyebrow">THE LATEST</p><h2>Explore posts</h2></div><span className="muted">{posts.length} shown</span></div>
        {loading ? <div className="empty">Loading posts…</div> : posts.length === 0 ? <div className="empty"><h3>No posts found</h3><p>Try another search or create the first post.</p><button className="primary" onClick={openCreate}>Write a post</button></div> :
          <div className="post-grid">{posts.map(post => <article className="post-card" key={post.id}>
            <div className="card-top"><span className="category-label">{post.category?.name || 'Uncategorized'}</span><span className="date">{new Date(post.createdAt).toLocaleDateString()}</span></div>
            <button className="card-title" onClick={() => loadDetail(post.id)}>{post.title}</button>
            <p className="excerpt">{post.content.length > 150 ? post.content.slice(0, 150) + '…' : post.content}</p>
            <div className="tag-row">{post.tags.map(t => <span className="tag" key={t.id}>{t.name}</span>)}</div>
            <div className="card-footer"><span>By <strong>{post.author.name}</strong></span><button className="comment-count" onClick={() => loadDetail(post.id)}>◷ {post.commentsCount} comments</button></div>
          </article>)}</div>}
        <div className="pagination"><button className="secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Previous</button><span>Page {page} of {totalPages}</span><button className="secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button></div>
      </>}
    </main>
    <footer>PostsHub <span>Built with React, Express & PostgreSQL</span></footer>
  </div>;
}
