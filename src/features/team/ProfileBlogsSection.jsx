import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ExternalLink, PlusCircle } from 'lucide-react';
import { isRenderableImageUrl, isValidExternalUrl } from '../../shared/utils/navigation';
import MemberPostsPanel from '../auth/MemberPostsPanel';

export function ProfileBlogsSection({
  soluper,
  theme = 'dark',
  canManage = false,
  onRefreshProfile,
  onSessionExpired,
  cardClass = '',
  textClass = 'text-white',
  subTextClass = 'text-slate-400',
}) {
  const navigate = useNavigate();
  const [showManager, setShowManager] = useState(false);
  const [expandedPostId, setExpandedPostId] = useState(null);
  const blogs = Array.isArray(soluper?.blogs) ? soluper.blogs : [];
  const isBot = theme === 'bot';
  const isLight = theme === 'light';

  return (
    <div className="space-y-6 animate-[fade-in_0.4s_ease-out]">
      <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${cardClass}`}>
        <div>
          <h3
            className={`font-extrabold flex items-center gap-2.5 ${
              isBot
                ? 'text-green-400 font-mono'
                : isLight
                  ? 'text-[#8a6500] tracking-wide text-lg'
                  : 'text-[#D4AF37] tracking-wide text-lg'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            Published Blogs ({blogs.length})
          </h3>
          <p className={`text-xs mt-1 ${subTextClass}`}>
            Articles &amp; engineering dispatches written by {soluper?.name || 'this member'}.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowManager((prev) => !prev)}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 border transition-all ${
              isBot
                ? 'border-green-500 bg-black text-green-400 hover:bg-green-950/40 rounded-none font-mono'
                : isLight
                  ? 'bg-[#8a6500] hover:bg-[#705200] text-white border-[#8a6500] rounded-xl'
                  : 'bg-amber-600 hover:bg-amber-500 text-white border-amber-600 rounded-xl'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            {showManager ? 'Hide Blog Composer' : 'Add / Manage Blog'}
          </button>
        )}
      </div>

      {canManage && showManager && (
        <MemberPostsPanel
          theme={theme}
          onSessionExpired={onSessionExpired}
          onSuccess={async () => {
            if (onRefreshProfile) {
              await onRefreshProfile();
            }
          }}
        />
      )}

      {blogs.length === 0 ? (
        <div className={`p-8 rounded-2xl border text-center text-sm ${cardClass} ${subTextClass}`}>
          No published blogs shared by {soluper?.name || 'this member'} yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {blogs.map((post) => {
            const isExpanded = expandedPostId === post.id;
            const hasValidSourceUrl = isValidExternalUrl(post.sourceUrl);
            return (
              <article key={post.id} className={`p-6 rounded-2xl border space-y-3 ${cardClass}`}>
                {isRenderableImageUrl(post.coverImageUrl) && (
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="w-full max-h-72 object-cover rounded-xl border border-current/10"
                  />
                )}

                <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-wider ${subTextClass}`}>
                  <span>#{post.targetSection || 'blogs'}</span>
                  <span>
                    {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : ''}
                  </span>
                </div>

                <h4 className={`text-xl font-bold ${textClass}`}>{post.title}</h4>

                {Array.isArray(post.tags) && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2 py-0.5 text-[11px] font-bold rounded-full border ${
                          isBot
                            ? 'border-green-800 text-green-400 rounded-none font-mono'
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

                <p className={`text-sm leading-relaxed ${subTextClass}`}>{post.summary}</p>

                {isExpanded && (
                  <div className={`text-sm leading-relaxed whitespace-pre-line pt-3 border-t border-current/15 ${textClass}`}>
                    {post.content}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (post.slug) {
                        navigate(`/blogs/${post.slug}`);
                      } else {
                        setExpandedPostId(isExpanded ? null : post.id);
                      }
                    }}
                    className={`text-xs font-bold uppercase tracking-wider ${
                      isBot ? 'text-green-400' : isLight ? 'text-[#8a6500]' : 'text-[#D4AF37]'
                    }`}
                  >
                    {isExpanded ? 'Show Less' : 'Read Full Post'}
                  </button>

                  {(post.sourceName || hasValidSourceUrl) && (
                    <div className={`text-xs flex items-center gap-1.5 ${subTextClass}`}>
                      <span className="font-semibold">Source:</span>
                      {hasValidSourceUrl ? (
                        <a
                          href={post.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 font-bold underline underline-offset-2 ${
                            isBot ? 'text-green-400' : 'text-amber-500 hover:text-amber-400'
                          }`}
                        >
                          <span>{post.sourceName || post.sourceUrl}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span>{post.sourceName}</span>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
