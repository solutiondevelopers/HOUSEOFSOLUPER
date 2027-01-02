import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { WORKSPACE_SECTIONS } from './data/workspaceData';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { isRenderableImageUrl, isValidExternalUrl } from '../../shared/utils/navigation';
import MemberPostsPanel from '../auth/MemberPostsPanel';
import { WorkspaceHeader } from './WorkspaceHeader';

export const WorkspaceContentPage = ({
  sectionId,
  theme,
  toggleTheme,
  onNavigate,
}) => {
  const config = WORKSPACE_SECTIONS[sectionId] || WORKSPACE_SECTIONS.blogs;
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const [blogPage, setBlogPage] = useState(0);
  const [composerOpen, setComposerOpen] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const publishedPosts = (cms?.publicPosts || []).filter(
    (post) => post.status === 'PUBLISHED' && !post.isDeleted && post.targetSection === sectionId,
  );
  const blogsPerRow = 3;
  const totalBlogPages = Math.max(1, Math.ceil(publishedPosts.length / blogsPerRow));
  const currentBlogPage = Math.min(blogPage, totalBlogPages - 1);
  const visiblePosts = publishedPosts.slice(
    currentBlogPage * blogsPerRow,
    (currentBlogPage + 1) * blogsPerRow,
  );
  const canCreateBlog = Boolean(
    user && (user.role === 'MEMBER' || user.role === 'ADMIN' || user.role === 'SUPERADMIN'),
  );

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setComposerOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const currentPath =
    sectionId === 'studio'
      ? '/studio'
      : sectionId === 'joining'
        ? '/joining-portal'
        : sectionId === 'community'
          ? '/community'
          : sectionId === 'signin'
            ? '/signin'
            : '/';

  const isLight = theme === 'light';
  const isBot = theme === 'bot';

  const pageSurface = isBot
    ? 'bg-black text-green-400'
    : isLight
      ? 'bg-white text-black'
      : 'bg-[#09090b] text-white';

  return (
    <div className={`flex-1 flex flex-col min-w-0 ${pageSurface}`}>
      <WorkspaceHeader
        theme={theme}
        toggleTheme={toggleTheme}
        currentPath={currentPath}
        onNavigate={onNavigate}
        canCreateBlog={canCreateBlog}
        onOpenComposer={() => {
          setUploadNotice('');
          setComposerOpen(true);
        }}
      />

      {/* Top-Left Compact 3-Card Blog Shelf + Clean Centered Hero */}
      <section className="flex-1 flex flex-col max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {uploadNotice && (
          <div className="w-full max-w-xl mx-auto mb-4 p-2.5 border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
            <span>{uploadNotice}</span>
            <button
              type="button"
              onClick={() => setUploadNotice('')}
              aria-label="Dismiss notice"
              className="opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {publishedPosts.length > 0 && (
          <div className="w-full flex justify-start pb-6">
            <section
              aria-label="Latest Blogs"
              className={`w-full ${
                publishedPosts.length === 1
                  ? 'sm:max-w-[320px]'
                  : publishedPosts.length === 2
                    ? 'sm:max-w-[630px]'
                    : 'md:max-w-[920px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5 px-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`text-xs font-bold uppercase tracking-widest ${
                      isBot ? 'text-green-400 font-mono' : isLight ? 'text-[#910000]' : 'text-[#886237]'
                    }`}
                  >
                    Latest Blogs
                  </span>
                  <span className="text-[11px] opacity-65">({publishedPosts.length})</span>
                </div>

                {totalBlogPages > 1 && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setBlogPage((prev) => Math.max(0, prev - 1))}
                      disabled={currentBlogPage === 0}
                      aria-label="Previous blogs"
                      className={`p-1.5 border transition-colors disabled:opacity-35 ${
                        isBot
                          ? 'border-green-800 text-green-400 rounded-none'
                          : isLight
                            ? 'border-neutral-300 text-black hover:border-[#910000] rounded-lg'
                            : 'border-zinc-700 text-zinc-200 hover:border-[#886237] rounded-lg'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] opacity-70 tabular-nums px-1">
                      {currentBlogPage + 1}/{totalBlogPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBlogPage((prev) => Math.min(totalBlogPages - 1, prev + 1))}
                      disabled={currentBlogPage >= totalBlogPages - 1}
                      aria-label="Next blogs"
                      className={`p-1.5 border transition-colors disabled:opacity-35 ${
                        isBot
                          ? 'border-green-800 text-green-400 rounded-none'
                          : isLight
                            ? 'border-neutral-300 text-black hover:border-[#910000] rounded-lg'
                            : 'border-zinc-700 text-zinc-200 hover:border-[#886237] rounded-lg'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div
                className={`grid grid-cols-1 gap-3.5 ${
                  publishedPosts.length === 1
                    ? ''
                    : publishedPosts.length === 2
                      ? 'sm:grid-cols-2'
                      : 'sm:grid-cols-3'
                }`}
              >
                {visiblePosts.map((post) => {
                  const hasValidSourceUrl = isValidExternalUrl(post.sourceUrl);
                  return (
                    <article
                      key={post.id}
                      className={`border p-3.5 sm:p-4 flex flex-col justify-between transition-colors ${
                        isBot
                          ? 'border-green-900 bg-black text-green-400 font-mono rounded-none'
                          : isLight
                            ? 'border-neutral-200 bg-white text-black rounded-xl shadow-sm'
                            : 'border-zinc-800 bg-zinc-950 text-white rounded-xl'
                      }`}
                    >
                      <div>
                        {isRenderableImageUrl(post.coverImageUrl) && (
                          <img
                            src={post.coverImageUrl}
                            alt={post.title}
                            className="w-full h-28 sm:h-32 object-cover rounded-lg mb-2.5 border border-current/10"
                          />
                        )}
                        <div className="flex items-center justify-between gap-1.5 text-[11px] opacity-65 mb-1 truncate">
                          <span className="truncate">
                            {post.author?.displayName || post.author?.username || 'Soluper'}
                          </span>
                          {post.publishedAt && (
                            <span className="flex-shrink-0">
                              {new Date(post.publishedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <h2 className="text-sm font-bold leading-snug line-clamp-2 mb-1.5">
                          {post.title}
                        </h2>
                        {Array.isArray(post.tags) && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {post.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                  isBot
                                    ? 'border-green-800 text-green-400 rounded-none'
                                    : isLight
                                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                                }`}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <p
                          className={`text-xs leading-relaxed line-clamp-2 mb-3 ${
                            isBot ? 'text-green-600' : isLight ? 'text-neutral-700' : 'text-zinc-300'
                          }`}
                        >
                          {post.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-current/10">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/blogs/${post.slug || post.id}`)}
                          className={`text-[11px] font-bold uppercase tracking-wider flex-shrink-0 ${
                            isBot ? 'text-green-400 hover:underline' : 'text-[#910000] hover:underline'
                          }`}
                        >
                          Read Full Post
                        </button>

                        {(post.sourceName || hasValidSourceUrl) && (
                          <div className="text-[11px] min-w-0 truncate opacity-85">
                            {hasValidSourceUrl ? (
                              <a
                                href={post.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 font-semibold underline underline-offset-2 truncate max-w-[140px] ${
                                  isBot ? 'text-green-400' : 'text-[#910000]'
                                }`}
                              >
                                <span className="truncate">{post.sourceName || post.sourceUrl}</span>
                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              </a>
                            ) : (
                              <span className="truncate">{post.sourceName}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        <div className="flex-1 flex items-center justify-center py-6 sm:py-10">
          <div className="w-full max-w-2xl text-center space-y-4">
            <h1
              className={`text-2xl sm:text-4xl font-bold tracking-tight ${
                isBot ? 'text-green-400 font-mono' : isLight ? 'text-black' : 'text-white'
              }`}
            >
              {config.title}
            </h1>

            <p
              className={`text-sm sm:text-base leading-relaxed ${
                isBot ? 'text-green-600 font-mono' : isLight ? 'text-black' : 'text-zinc-200'
              }`}
            >
              {config.description}
            </p>

            <p
              className={`text-sm sm:text-base font-medium ${
                isBot ? 'text-green-500 font-mono' : isLight ? 'text-black' : 'text-zinc-100'
              }`}
            >
              Till then stay tuned and visit{' '}
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className={`font-bold underline underline-offset-4 transition-opacity hover:opacity-80 focus:outline-none ${
                  isBot ? 'text-green-400' : 'text-[#910000]'
                }`}
              >
                Solupers Portfolio
              </button>
              .
            </p>
          </div>
        </div>
      </section>

      {canCreateBlog && composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Upload Blog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerOpen(false);
          }}
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Close blog upload modal"
              className="absolute right-4 top-4 z-10 p-1.5 rounded-lg border border-current/20 opacity-80 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
            <MemberPostsPanel
              theme={theme}
              mode="composer"
              defaultTargetSection={
                ['blogs', 'studio', 'tracks', 'community'].includes(sectionId)
                  ? sectionId
                  : 'blogs'
              }
              onSessionExpired={() => refreshSession()}
              onCancel={() => setComposerOpen(false)}
              onSuccess={(savedPost) => {
                setComposerOpen(false);
                if (savedPost?.status === 'PUBLISHED') {
                  setBlogPage(0);
                  setUploadNotice(`Published "${savedPost.title}" to the site.`);
                } else if (savedPost?.status === 'DRAFT') {
                  setUploadNotice(`Saved draft "${savedPost.title}".`);
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
