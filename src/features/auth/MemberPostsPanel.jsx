import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileEdit, ImagePlus, PlusCircle, Send, Trash2 } from 'lucide-react';
import {
  createMemberPost,
  deleteMemberPost,
  fetchMyPosts,
  updateMemberPost,
  uploadSiteMedia,
} from '../../api/cms';
import { useSiteContent } from '../../context/siteContentState';
import {
  isRenderableImageUrl,
  isValidExternalUrl,
  resolveAchievementImageUrl,
} from '../../shared/utils/navigation';
import { getPortalThemeClasses } from './portalStyles';

const TARGET_SECTION_OPTIONS = [
  { value: 'blogs', label: "Soluper's Blogs (Main Starting Page)" },
  { value: 'studio', label: "Soluper's Studio" },
  { value: 'tracks', label: 'Tracks' },
  { value: 'community', label: 'Community' },
];

function parseTagsInput(raw) {
  const seen = new Set();
  const list = [];
  for (const part of String(raw || '').split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(clean.slice(0, 32));
    }
    if (list.length >= 6) break;
  }
  return list;
}

export default function MemberPostsPanel({
  theme = 'dark',
  onSessionExpired,
  mode = 'full',
  defaultTargetSection = 'blogs',
  onSuccess,
  onCancel,
}) {
  const cms = useSiteContent();
  const { cardClass, subCardClass, inputClass, mutedText, primaryBtnClass } =
    getPortalThemeClasses(theme);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(mode === 'full');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const buildEmptyForm = useCallback(
    () => ({
      title: '',
      targetSection: defaultTargetSection || 'blogs',
      summary: '',
      content: '',
      coverImageUrl: '',
      sourceName: '',
      sourceUrl: '',
      tagsText: '',
    }),
    [defaultTargetSection],
  );

  const [form, setForm] = useState(buildEmptyForm);

  const loadPosts = useCallback(async () => {
    if (mode !== 'full') {
      setLoading(false);
      return;
    }
    try {
      const res = await fetchMyPosts();
      setPosts(res?.posts || []);
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [mode, onSessionExpired]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const resetForm = () => {
    setEditingId(null);
    setForm(buildEmptyForm());
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    setError('');
    try {
      const res = await uploadSiteMedia(file);
      if (res?.media?.url) {
        setForm((p) => ({
          ...p,
          coverImageUrl: resolveAchievementImageUrl(res.media.url),
        }));
      }
    } catch (err) {
      setError(err?.message || 'Unable to upload cover image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmitPost = async (statusChoice) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        title: form.title,
        targetSection: form.targetSection,
        summary: form.summary,
        content: form.content,
        coverImageUrl: form.coverImageUrl,
        sourceName: form.sourceName,
        sourceUrl: form.sourceUrl,
        tags: parseTagsInput(form.tagsText),
        status: statusChoice,
      };
      const response = editingId
        ? await updateMemberPost(editingId, payload)
        : await createMemberPost(payload);

      if (statusChoice === 'PUBLISHED') {
        setMessage(
          editingId
            ? 'Updated blog published to the main site.'
            : 'Published directly to the main site.',
        );
      } else {
        setMessage(editingId ? 'Updated draft saved.' : 'Saved new blog draft.');
      }

      resetForm();
      if (cms?.refreshPublicPosts) {
        await cms.refreshPublicPosts();
      }
      await loadPosts();
      if (onSuccess) {
        await onSuccess(response?.post || null);
      }
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
      setError(err?.message || 'Unable to save blog.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post) => {
    setError('');
    setMessage('');
    try {
      await deleteMemberPost(post.id);
      if (editingId === post.id) resetForm();
      setMessage(`Deleted "${post.title}".`);
      if (cms?.refreshPublicPosts) {
        await cms.refreshPublicPosts();
      }
      await loadPosts();
      if (onSuccess) {
        await onSuccess(null);
      }
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
      setError(err?.message || 'Unable to delete post.');
    }
  };

  const startEdit = (post) => {
    setEditingId(post.id);
    setForm({
      title: post.title || '',
      targetSection: post.targetSection || 'blogs',
      summary: post.summary || '',
      content: post.content || '',
      coverImageUrl: post.coverImageUrl || '',
      sourceName: post.sourceName || '',
      sourceUrl: post.sourceUrl || '',
      tagsText: Array.isArray(post.tags) ? post.tags.join(', ') : '',
    });
    setMessage('');
    setError('');
  };

  return (
    <div className={`p-6 border space-y-5 ${cardClass}`}>
      <div>
        <div className="flex items-center gap-2">
          <FileEdit className="w-4 h-4 text-amber-500" />
          <h2 className="text-base font-bold uppercase tracking-wider">
            {mode === 'composer'
              ? 'Write & Upload Blog'
              : 'Public Blogs & Starting-Page Content'}
          </h2>
        </div>
        <p className={`text-xs mt-1 ${mutedText}`}>
          Create and publish blogs with cover image, description, source attribution, and tags straight to the main site.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 border border-red-500/30 bg-red-500/10 text-red-400 rounded-xl text-xs"
        >
          {error}
        </div>
      )}
      {message && (
        <div className="p-3 border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 rounded-xl text-xs">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Post Title
          </label>
          <input
            type="text"
            aria-label="Blog post title"
            placeholder="e.g. Zero-Downtime Postgres Migrations at Solupers"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div>
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Target Page Section
          </label>
          <select
            aria-label="Target public section"
            value={form.targetSection}
            onChange={(e) => setForm((p) => ({ ...p, targetSection: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          >
            {TARGET_SECTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Description / Short Summary
          </label>
          <input
            type="text"
            aria-label="Blog post summary"
            placeholder="Brief description shown in the blog feed..."
            value={form.summary}
            onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div className="md:col-span-2 space-y-2">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="flex-1">
              <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
                Cover Image URL (optional)
              </label>
              <input
                type="text"
                aria-label="Cover image URL"
                placeholder="/api/site/media/... or https://..."
                value={form.coverImageUrl}
                onChange={(e) => setForm((p) => ({ ...p, coverImageUrl: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>
            <label className="px-3 py-2 text-xs font-bold uppercase border border-amber-500/40 text-amber-500 rounded-xl cursor-pointer inline-flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5" />
              {uploadingCover ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          {isRenderableImageUrl(form.coverImageUrl) && (
            <img
              src={form.coverImageUrl}
              alt="Blog cover preview"
              className="w-full max-h-48 object-cover rounded-xl border border-current/15"
            />
          )}
        </div>

        <div>
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Source Name / Reference (optional)
          </label>
          <input
            type="text"
            aria-label="Blog source name"
            maxLength={120}
            placeholder="e.g. Original Research, MDN Docs, GitHub Blog"
            value={form.sourceName}
            onChange={(e) => setForm((p) => ({ ...p, sourceName: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div>
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Source Link URL (optional)
          </label>
          <input
            type="url"
            aria-label="Blog source URL"
            maxLength={500}
            placeholder="https://..."
            value={form.sourceUrl}
            onChange={(e) => setForm((p) => ({ ...p, sourceUrl: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div className="md:col-span-2">
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Tags (comma-separated, up to 6)
          </label>
          <input
            type="text"
            aria-label="Blog tags"
            placeholder="React, Postgres, Architecture"
            value={form.tagsText}
            onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div className="md:col-span-2">
          <label className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}>
            Full Blog Article
          </label>
          <textarea
            rows={5}
            aria-label="Blog post content"
            placeholder="Write your full article, steps, code insights, and takeaways..."
            value={form.content}
            onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={saving || uploadingCover}
          onClick={() => handleSubmitPost('PUBLISHED')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50 ${primaryBtnClass}`}
        >
          <Send className="w-3.5 h-3.5" />
          Publish to Main Site
        </button>

        <button
          type="button"
          disabled={saving || uploadingCover}
          onClick={() => handleSubmitPost('DRAFT')}
          className="px-4 py-2 text-xs font-bold uppercase border border-amber-500/40 text-amber-500 rounded-xl hover:bg-amber-500/10 inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          {editingId ? 'Save Draft Changes' : 'Save Draft'}
        </button>

        {(editingId || onCancel) && (
          <button
            type="button"
            onClick={editingId ? resetForm : onCancel}
            className="px-3 py-2 text-xs font-bold uppercase border border-slate-500/40 rounded-xl"
          >
            {editingId ? 'Cancel Edit' : 'Cancel'}
          </button>
        )}
      </div>

      {mode === 'full' && (
        <div className="pt-3 border-t border-slate-500/20 space-y-2.5">
          <h3 className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>
            My Drafts &amp; Published Blogs ({posts.length})
          </h3>
          {loading ? (
            <p className={`text-xs ${mutedText}`}>Loading your posts...</p>
          ) : posts.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>No blogs uploaded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className={`p-3 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${subCardClass}`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold truncate">{post.title}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 border border-amber-500/30 text-amber-500 rounded-full">
                        {post.status}
                      </span>
                      <span className={`text-[10px] uppercase ${mutedText}`}>
                        #{post.targetSection}
                      </span>
                    </div>
                    <p className={`text-xs truncate ${mutedText}`}>{post.summary}</p>
                    {(post.sourceName || isValidExternalUrl(post.sourceUrl)) && (
                      <div className={`text-[11px] flex items-center gap-1 ${mutedText}`}>
                        <span>Source:</span>
                        {isValidExternalUrl(post.sourceUrl) ? (
                          <a
                            href={post.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-amber-500 underline"
                          >
                            <span>{post.sourceName || post.sourceUrl}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span>{post.sourceName}</span>
                        )}
                      </div>
                    )}
                    {post.reviewNote && (
                      <p className="text-[11px] text-amber-500">
                        Review note: {post.reviewNote}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(post)}
                      className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 rounded-lg hover:bg-slate-500/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      aria-label={`Delete post ${post.title}`}
                      className="px-2.5 py-1 text-[11px] font-bold uppercase border border-red-500/40 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
