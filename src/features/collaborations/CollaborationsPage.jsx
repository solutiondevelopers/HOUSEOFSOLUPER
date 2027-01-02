import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { uploadAchievementPhoto } from '../../api/team';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { Button } from '../../shared/components/Button';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { scrollToContact } from '../../shared/utils/navigation';
import { COLLABORATIONS } from './data/collaborationsData';

const EMPTY_COLLAB_DRAFT = {
  name: '',
  subtitle: '',
  desc: '',
  logo: '',
  url: '',
};

function serializeCollabItem(item, fallbackId) {
  return {
    id: item.id ?? fallbackId,
    name: item.name,
    ...(item.subtitle ? { subtitle: item.subtitle } : {}),
    desc: item.desc,
    logo: item.logo,
    ...(item.logoAlt ? { logoAlt: item.logoAlt } : {}),
    ...(item.logoClassName ? { logoClassName: item.logoClassName } : {}),
    ...(item.url ? { url: item.url } : {}),
  };
}

export const CollaborationsPage = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const collabs = cms?.siteContent?.collaborations?.items || COLLABORATIONS;

  const [showModal, setShowModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState(EMPTY_COLLAB_DRAFT);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const logoInputRef = useRef(null);

  const isBot = theme === 'bot';
  const isLight = theme === 'light';

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving collaboration changes requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const persistCollabs = async (nextItems, summary) => {
    await saveAdminSiteSection('collaborations', {
      data: { items: nextItems },
      summary,
    });
    if (cms?.refreshSiteContent) {
      await cms.refreshSiteContent();
    }
  };

  const openAddModal = () => {
    setErrorMsg('');
    setEditingIndex(null);
    setDraft(EMPTY_COLLAB_DRAFT);
    setShowModal(true);
  };

  const openEditModal = (item, idx) => {
    setErrorMsg('');
    setEditingIndex(idx);
    setDraft({
      name: item.name || '',
      subtitle: item.subtitle || '',
      desc: item.desc || '',
      logo: item.logo || '',
      url: item.url || '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingIndex(null);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    setErrorMsg('');
    let previewToRevoke = '';
    try {
      const prepared = await prepareAchievementPhoto(file);
      previewToRevoke = prepared.previewUrl;
      const res = await uploadAchievementPhoto(prepared.blob, file.name || 'collab-logo.png');
      const url = res?.media?.url;
      if (!url) throw new Error('Upload succeeded without returning an image URL.');
      setDraft((prev) => ({ ...prev, logo: url }));
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to upload logo image.'));
    } finally {
      if (previewToRevoke && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewToRevoke);
      }
      setUploadingLogo(false);
    }
  };

  const handleSaveCollab = async (e) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.desc.trim() || !draft.logo.trim()) {
      setErrorMsg('Please enter a name, description, and logo image.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const existing = collabs.map((item, idx) => serializeCollabItem(item, `collab-${idx + 1}`));

      if (editingIndex !== null) {
        const prevItem = existing[editingIndex];
        const updatedItem = serializeCollabItem(
          {
            ...prevItem,
            id: prevItem?.id ?? `collab-${Date.now()}`,
            name: draft.name.trim(),
            subtitle: draft.subtitle.trim() || undefined,
            desc: draft.desc.trim(),
            logo: draft.logo.trim(),
            logoAlt: prevItem?.logoAlt || `${draft.name.trim()} logo`,
            logoClassName: prevItem?.logoClassName || 'max-h-16 max-w-[150px]',
            url: draft.url.trim() || undefined,
          },
          `collab-${editingIndex + 1}`,
        );
        const nextItems = existing.map((item, idx) =>
          idx === editingIndex ? updatedItem : item,
        );
        await persistCollabs(nextItems, `Updated collaboration "${updatedItem.name}"`);
        setDraft(EMPTY_COLLAB_DRAFT);
        closeModal();
        setStatusMsg(`Updated collaboration "${updatedItem.name}".`);
      } else {
        const createdItem = serializeCollabItem(
          {
            id: `collab-${Date.now()}`,
            name: draft.name.trim(),
            subtitle: draft.subtitle.trim() || undefined,
            desc: draft.desc.trim(),
            logo: draft.logo.trim(),
            logoAlt: `${draft.name.trim()} logo`,
            logoClassName: 'max-h-16 max-w-[150px]',
            url: draft.url.trim() || undefined,
          },
          `collab-${existing.length + 1}`,
        );
        await persistCollabs(
          [...existing, createdItem],
          `Added collaboration "${createdItem.name}"`,
        );
        setDraft(EMPTY_COLLAB_DRAFT);
        closeModal();
        setStatusMsg(`Added collaboration "${createdItem.name}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingIndex !== null ? 'Failed to update collaboration.' : 'Failed to add collaboration.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCollab = async (index) => {
    if (!isSuperAdmin) return;
    const removed = collabs[index];
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const nextItems = collabs
        .filter((_, idx) => idx !== index)
        .map((item, idx) => serializeCollabItem(item, `collab-${idx + 1}`));
      await persistCollabs(nextItems, `Removed collaboration "${removed?.name || index + 1}"`);
      setStatusMsg(`Removed collaboration "${removed?.name || index + 1}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to remove collaboration.'));
    } finally {
      setSaving(false);
    }
  };

  const cardSurfaceClass = isBot
    ? 'bg-black/90 border-green-900 hover:border-green-500'
    : isLight
      ? 'bg-white border-slate-200 shadow-sm hover:shadow-lg hover:border-[#886237]/60'
      : 'bg-slate-900/80 border-slate-800 shadow-sm hover:shadow-lg hover:border-[#886237]/70';

  const logoStageClass = isBot
    ? 'bg-white/95 border-green-800/60'
    : isLight
      ? 'bg-slate-50 border-slate-200/80'
      : 'bg-white border-white/10';

  const linkClass = isBot
    ? 'text-green-400 hover:text-green-300 border-green-800 hover:border-green-500 focus-visible:ring-green-500 font-mono'
    : isLight
      ? 'text-[#910000] hover:text-[#750000] border-[#886237]/40 hover:border-[#910000] hover:bg-[#fdf2f2] focus-visible:ring-[#910000]'
      : 'text-[#ebc0c0] hover:text-white border-[#886237]/60 hover:border-[#910000] hover:bg-[#910000]/20 focus-visible:ring-[#886237]';

  const modalClass = isBot
    ? 'border-green-700 bg-black text-green-400 font-mono rounded-none'
    : isLight
      ? 'border-slate-200 bg-white text-slate-900 rounded-2xl'
      : 'border-slate-700 bg-slate-950 text-white rounded-2xl';

  const inputClass = isBot
    ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
    : isLight
      ? 'border-slate-300 bg-white text-slate-900 rounded-xl focus:border-amber-500'
      : 'border-slate-700 bg-slate-900 text-white rounded-xl focus:border-amber-500';

  return (
    <section
      aria-label="Our Collaborations & Community Network"
      className="px-6 pb-24 min-h-screen pt-24 bg-transparent relative z-10 overflow-hidden"
    >
      {/* Subtle Background Network Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-20" aria-hidden="true">
        <div
          className={`absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-[100px] ${
            isBot ? 'bg-green-900' : 'bg-amber-500'
          }`}
        />
        <div
          className={`absolute bottom-0 -left-20 w-80 h-80 rounded-full blur-[80px] ${
            isBot ? 'bg-green-900' : 'bg-[#886237]'
          }`}
        />
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="collabs-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={isBot ? '#22c55e' : isLight ? '#cbd5e1' : '#334155'}
                strokeWidth="0.5"
                opacity="0.3"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#collabs-grid)" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col items-center mb-12">
          <SectionTitle
            theme={theme}
            title="Our Collaborations & Community Network"
            subtitle="Connecting students with developer communities, industry technologies, and opportunities to learn, build, and innovate."
          />

          {isSuperAdmin && (
            <div className="mt-4 space-y-3 w-full">
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={openAddModal}
                  className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Collab</span>
                </button>
              </div>
              {errorMsg && (
                <div role="alert" className="max-w-2xl mx-auto p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs text-center">
                  {errorMsg}
                </div>
              )}
              {statusMsg && (
                <div role="status" className="max-w-2xl mx-auto p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {collabs.map((item, idx) => (
            <article
              key={item.id ?? `${item.name}-${idx}`}
              className={`group h-full flex flex-col rounded-2xl border p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${cardSurfaceClass}`}
            >
              {/* Logo Stage */}
              <div
                className={`h-28 w-full rounded-xl border flex items-center justify-center p-5 mb-6 ${logoStageClass}`}
              >
                <img
                  src={item.logo}
                  alt={item.logoAlt || `${item.name} logo`}
                  loading="lazy"
                  decoding="async"
                  className={`w-auto h-auto object-contain select-none ${item.logoClassName || 'max-h-16 max-w-[150px]'}`}
                />
              </div>

              {/* Card Body */}
              <div className="flex flex-col flex-1">
                <h3
                  className={`text-xl font-bold tracking-tight mb-1 ${
                    isBot
                      ? 'text-green-400 font-mono'
                      : isLight
                        ? 'text-slate-900'
                        : 'text-white'
                  }`}
                >
                  {item.name}
                </h3>
                {item.subtitle && (
                  <p
                    className={`text-xs font-semibold uppercase tracking-wider mb-3 ${
                      isBot
                        ? 'text-green-600 font-mono'
                        : isLight
                          ? 'text-[#886237]'
                          : 'text-[#d9b382]'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                )}
                <p
                  className={`text-sm leading-relaxed mb-6 ${
                    isBot
                      ? 'text-green-700 font-mono'
                      : isLight
                        ? 'text-slate-600'
                        : 'text-slate-300'
                  }`}
                >
                  {item.desc}
                </p>

                <div className="mt-auto space-y-2">
                  {item.url && (
                    <div
                      className={`pt-4 border-t ${
                        isBot
                          ? 'border-green-900'
                          : isLight
                            ? 'border-slate-100'
                            : 'border-slate-800'
                      }`}
                    >
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:transition-none ${linkClass} ${
                          isLight ? 'focus-visible:ring-offset-white' : 'focus-visible:ring-offset-slate-900'
                        }`}
                      >
                        <span>Explore Community</span>
                        <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {isSuperAdmin && (
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditModal(item, idx)}
                        aria-label={`Edit collab ${item.name}`}
                        className="flex-1 px-2.5 py-1.5 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center justify-center gap-1 disabled:opacity-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleRemoveCollab(idx)}
                        aria-label={`Remove collab ${item.name}`}
                        className="flex-1 px-2.5 py-1.5 text-[11px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center justify-center gap-1 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Neutral Community Contact Callout */}
        <div
          className={`mt-16 p-8 sm:p-10 rounded-3xl text-center border relative overflow-hidden ${
            isBot
              ? 'bg-green-900/10 border-green-800'
              : isLight
                ? 'bg-gradient-to-r from-[#fdf2f2] to-slate-50 border-slate-200'
                : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div
            className={`inline-flex items-center justify-center p-3.5 rounded-full mb-4 ${
              isBot ? 'bg-green-900/20 text-green-500' : 'bg-[#910000]/10 text-[#910000]'
            }`}
          >
            <Users className="w-7 h-7" aria-hidden="true" />
          </div>
          <h3
            className={`text-2xl font-bold mb-3 ${
              isBot ? 'text-green-400 font-mono' : isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            Connect With House of Solupers
          </h3>
          <p
            className={`max-w-xl mx-auto mb-8 text-sm sm:text-base ${
              isBot ? 'text-green-700 font-mono' : isLight ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            Interested in hosting a workshop, hackathon session, or student developer initiative together? Reach out to our team.
          </p>
          <Button type="button" onClick={scrollToContact} theme={theme} variant="primary" icon={Mail}>
            Get in Touch
          </Button>
        </div>
      </div>

      {/* Superadmin Add / Edit Collaboration Modal */}
      {isSuperAdmin && showModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveCollab}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg border p-6 space-y-4 shadow-2xl ${modalClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingIndex !== null ? 'Edit Collaboration' : 'Add New Collaboration'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close collaboration dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-amber-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="collab-name" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Community / Partner Name
                </label>
                <input
                  id="collab-name"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g. GDG Pune"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="collab-subtitle" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Subtitle (optional)
                </label>
                <input
                  id="collab-subtitle"
                  type="text"
                  maxLength={120}
                  placeholder="e.g. Google Developer Group"
                  value={draft.subtitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="collab-desc" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Description
              </label>
              <textarea
                id="collab-desc"
                required
                rows={3}
                maxLength={600}
                placeholder="Describe this collaboration..."
                value={draft.desc}
                onChange={(e) => setDraft((prev) => ({ ...prev, desc: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>

            <div>
              <label htmlFor="collab-url" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Website URL (optional)
              </label>
              <input
                id="collab-url"
                type="text"
                maxLength={500}
                placeholder="https://example.org"
                value={draft.url}
                onChange={(e) => setDraft((prev) => ({ ...prev, url: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="collab-logo-url" className="block text-[11px] uppercase tracking-wider text-slate-400">
                Logo Image
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload collaboration logo"
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingLogo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>{draft.logo ? 'Change Logo' : 'Choose Logo'}</span>
                </button>
                {draft.logo && (
                  <img
                    src={draft.logo}
                    alt="Collaboration logo preview"
                    className="h-10 max-w-[100px] object-contain rounded-lg border border-slate-700 bg-white p-1"
                  />
                )}
              </div>
              <input
                id="collab-logo-url"
                type="text"
                required
                maxLength={500}
                placeholder="Or paste logo URL (/images/... or https://...)"
                value={draft.logo}
                onChange={(e) => setDraft((prev) => ({ ...prev, logo: e.target.value }))}
                className={`w-full px-3 py-1.5 text-[11px] border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving || uploadingLogo}
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase border border-slate-500/40 hover:bg-slate-500/10 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingLogo}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {(saving || uploadingLogo) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {uploadingLogo
                    ? 'Uploading...'
                    : saving
                      ? 'Saving...'
                      : editingIndex !== null
                        ? 'Update Collab'
                        : 'Save Collab'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
