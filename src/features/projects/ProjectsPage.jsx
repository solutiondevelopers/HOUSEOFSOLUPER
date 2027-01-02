import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  ImagePlus,
  Layers,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Rocket,
  Shield,
  Terminal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { uploadAchievementPhoto } from '../../api/team';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { RevealOnScroll } from '../../shared/components/RevealOnScroll';
import { Button } from '../../shared/components/Button';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { isValidExternalUrl, scrollToContact } from '../../shared/utils/navigation';
import { PROJECTS } from './data/projectsData';

const PROJECT_DELAY_CLASSES = ['delay-0', 'delay-200', 'delay-[400ms]'];

const PROJECT_ICON_MAP = {
  Database,
  Zap,
  Terminal,
  Code2,
  Globe,
  Cpu,
  Layers,
  Rocket,
  Shield,
};

const PROJECT_ICON_OPTIONS = Object.keys(PROJECT_ICON_MAP);

const EMPTY_PROJECT_DRAFT = {
  title: '',
  desc: '',
  tagsInput: '',
  url: '',
  image: '',
  iconName: 'Terminal',
};

function renderProjectIcon(proj, className = 'w-6 h-6') {
  if (proj?.iconName && PROJECT_ICON_MAP[proj.iconName]) {
    const IconComp = PROJECT_ICON_MAP[proj.iconName];
    return <IconComp className={className} />;
  }
  if (React.isValidElement(proj?.icon)) {
    return React.cloneElement(proj.icon, { className });
  }
  return <Terminal className={className} />;
}

function serializeProjectItem(item, fallbackId) {
  const tags = Array.isArray(item.tags)
    ? item.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];
  return {
    id: item.id ?? fallbackId,
    title: item.title,
    desc: item.desc,
    tags,
    ...(item.image ? { image: item.image } : {}),
    ...(item.imageBg ? { imageBg: item.imageBg } : {}),
    ...(item.imageClass ? { imageClass: item.imageClass } : {}),
    ...(item.imageStyle ? { imageStyle: item.imageStyle } : {}),
    ...(item.url ? { url: item.url } : {}),
    iconName:
      item.iconName ||
      item.icon?.type?.displayName ||
      item.icon?.type?.name ||
      'Terminal',
  };
}

export const ProjectsPage = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const projectsList =
    cms?.siteContent?.projects?.items ||
    PROJECTS.map((item, idx) => serializeProjectItem(item, idx + 1));

  const [selectedProject, setSelectedProject] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState(EMPTY_PROJECT_DRAFT);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const imageInputRef = useRef(null);

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving project changes requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const persistProjects = async (nextItems, summary) => {
    await saveAdminSiteSection('projects', {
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
    setDraft(EMPTY_PROJECT_DRAFT);
    setShowModal(true);
  };

  const openEditModal = (proj, idx) => {
    setErrorMsg('');
    setEditingIndex(idx);
    setDraft({
      title: proj.title || '',
      desc: proj.desc || '',
      tagsInput: Array.isArray(proj.tags) ? proj.tags.join(', ') : '',
      url: proj.url || '',
      image: proj.image || '',
      iconName:
        proj.iconName ||
        proj.icon?.type?.displayName ||
        proj.icon?.type?.name ||
        'Terminal',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingIndex(null);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg('');
    let previewToRevoke = '';
    try {
      const prepared = await prepareAchievementPhoto(file);
      previewToRevoke = prepared.previewUrl;
      const res = await uploadAchievementPhoto(prepared.blob, file.name || 'project-image.jpg');
      const url = res?.media?.url;
      if (!url) throw new Error('Upload succeeded without returning an image URL.');
      setDraft((prev) => ({ ...prev, image: url }));
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to upload project image.'));
    } finally {
      if (previewToRevoke && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewToRevoke);
      }
      setUploadingImage(false);
    }
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.desc.trim()) {
      setErrorMsg('Please enter both a project title and description.');
      return;
    }

    const tags = draft.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const existing = projectsList.map((item, idx) => serializeProjectItem(item, idx + 1));

      if (editingIndex !== null) {
        const prevItem = existing[editingIndex];
        const updatedProject = serializeProjectItem(
          {
            ...prevItem,
            id: prevItem?.id ?? `proj-${Date.now()}`,
            title: draft.title.trim(),
            desc: draft.desc.trim(),
            tags,
            image: draft.image.trim() || undefined,
            url: draft.url.trim() || undefined,
            iconName: draft.iconName || 'Terminal',
          },
          editingIndex + 1,
        );
        const nextItems = existing.map((item, idx) =>
          idx === editingIndex ? updatedProject : item,
        );
        await persistProjects(nextItems, `Updated project "${updatedProject.title}"`);
        setDraft(EMPTY_PROJECT_DRAFT);
        closeModal();
        setStatusMsg(`Updated project "${updatedProject.title}".`);
      } else {
        const createdProject = serializeProjectItem(
          {
            id: `proj-${Date.now()}`,
            title: draft.title.trim(),
            desc: draft.desc.trim(),
            tags,
            image: draft.image.trim() || undefined,
            url: draft.url.trim() || undefined,
            iconName: draft.iconName || 'Terminal',
          },
          existing.length + 1,
        );
        await persistProjects([...existing, createdProject], `Added project "${createdProject.title}"`);
        setDraft(EMPTY_PROJECT_DRAFT);
        closeModal();
        setStatusMsg(`Added project "${createdProject.title}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingIndex !== null ? 'Failed to update project.' : 'Failed to add project.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveProject = async (index) => {
    if (!isSuperAdmin) return;
    const removed = projectsList[index];
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const nextItems = projectsList
        .filter((_, idx) => idx !== index)
        .map((item, idx) => serializeProjectItem(item, idx + 1));
      await persistProjects(nextItems, `Removed project "${removed?.title || index + 1}"`);
      if (selectedProject && selectedProject.title === removed?.title) {
        setSelectedProject(null);
      }
      setStatusMsg(`Removed project "${removed?.title || index + 1}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to remove project.'));
    } finally {
      setSaving(false);
    }
  };

  const modalBgClass =
    theme === 'bot'
      ? 'bg-black/95 border-green-700 text-green-400 font-mono rounded-none'
      : theme === 'light'
        ? 'bg-white border-slate-200 text-slate-900 rounded-3xl'
        : 'bg-slate-950/95 border-slate-800 text-white rounded-3xl';

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-300 bg-white text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-700 bg-slate-900 text-white rounded-xl focus:border-amber-500';

  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="The Arsenal" subtitle="Tools we've built for the community." />

        {isSuperAdmin && (
          <div className="mb-8 space-y-3">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Add Project</span>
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

        {projectsList.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            No projects listed yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {projectsList.map((proj, idx) => (
              <RevealOnScroll key={proj.id ?? `${proj.title}-${idx}`} className={PROJECT_DELAY_CLASSES[idx % PROJECT_DELAY_CLASSES.length]}>
                <div className={`group h-full flex flex-col overflow-hidden transition-all duration-300 backdrop-blur-md ${theme === 'bot' ? 'bg-black/80 border border-green-900 hover:border-green-500 rounded-none hover:shadow-[0_0_20px_rgba(34,197,94,0.1)]' : (theme === 'light' ? 'bg-white/80 rounded-2xl border border-slate-200 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-500/10' : 'bg-slate-900/80 rounded-2xl border border-slate-800 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-900/20')}`}>
                  <div className={`h-48 relative overflow-hidden flex items-center justify-center ${proj.image ? (proj.imageBg || 'bg-transparent') : (theme === 'bot' ? 'bg-green-900/10' : (theme === 'light' ? 'bg-slate-50/50' : 'bg-slate-800/50'))}`}>
                    {proj.image ? (
                      <img
                        src={proj.image}
                        alt={proj.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={proj.imageStyle}
                        className={proj.imageClass || 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'}
                      />
                    ) : (
                      <div className={`p-4 rounded-xl ${theme === 'bot' ? 'bg-black border border-green-700 text-green-500' : (theme === 'light' ? 'bg-white border border-slate-200 text-amber-500 shadow-sm' : 'bg-slate-950 border border-slate-700 text-white')}`}>
                        {renderProjectIcon(proj, 'w-8 h-8')}
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className={`text-xl font-bold transition-colors ${theme === 'bot' ? 'text-green-400 font-mono group-hover:text-green-300' : (theme === 'light' ? 'text-slate-900 group-hover:text-amber-600' : 'text-white group-hover:text-amber-400')}`}>{proj.title}</h3>
                      {isValidExternalUrl(proj.url) ? (
                        <a
                          href={proj.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${proj.title}`}
                          className={theme === 'bot' ? 'text-green-700 hover:text-green-400' : (theme === 'light' ? 'text-slate-400 hover:text-slate-700' : 'text-slate-500 hover:text-white')}
                        >
                          <ExternalLink className="w-5 h-5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedProject(proj)}
                          aria-label={`Inspect ${proj.title}`}
                          className={theme === 'bot' ? 'text-green-700 hover:text-green-400' : (theme === 'light' ? 'text-slate-400 hover:text-slate-700' : 'text-slate-500 hover:text-white')}
                        >
                          <ExternalLink className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                    <p className={`mb-6 flex-1 ${theme === 'bot' ? 'text-green-800 font-mono text-sm' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>{proj.desc}</p>
                    <div className="flex flex-wrap gap-2 mt-auto mb-6">
                      {(proj.tags || []).map((tag) => (
                        <span key={tag} className={`text-xs px-2 py-1 border ${theme === 'bot' ? 'font-mono text-green-500 bg-green-900/20 border-green-800 rounded-none' : (theme === 'light' ? 'font-mono text-amber-600 bg-amber-50 border-amber-200 rounded' : 'font-mono text-amber-300 bg-amber-900/20 border-amber-900/30 rounded')}`}>{tag}</span>
                      ))}
                    </div>
                    <Button
                      type="button"
                      onClick={() => setSelectedProject(proj)}
                      theme={theme}
                      variant="outline"
                      className="w-full"
                    >
                      {theme === 'bot' ? 'INIT_PROJECT' : 'View Details'}
                    </Button>

                    {isSuperAdmin && (
                      <div className="mt-3 pt-3 border-t border-slate-700/20 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => openEditModal(proj, idx)}
                          aria-label={`Edit project ${proj.title}`}
                          className="flex-1 px-2.5 py-1.5 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleRemoveProject(idx)}
                          aria-label={`Remove project ${proj.title}`}
                          className="flex-1 px-2.5 py-1.5 text-[11px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        )}
      </div>

      {/* Superadmin Add / Edit Project Modal */}
      {isSuperAdmin && showModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveProject}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg border p-6 space-y-4 shadow-2xl ${modalBgClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingIndex !== null ? 'Edit Project Details' : 'Add New Project'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close project dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-amber-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="project-title" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Project Title
                </label>
                <input
                  id="project-title"
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Soluper Hub"
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="project-icon" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Icon
                </label>
                <select
                  id="project-icon"
                  value={draft.iconName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, iconName: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                >
                  {PROJECT_ICON_OPTIONS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="project-desc" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Description
              </label>
              <textarea
                id="project-desc"
                required
                rows={3}
                maxLength={1000}
                placeholder="Describe what this project does..."
                value={draft.desc}
                onChange={(e) => setDraft((prev) => ({ ...prev, desc: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="project-tags" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Tags (comma-separated)
                </label>
                <input
                  id="project-tags"
                  type="text"
                  placeholder="React, Python, Docker"
                  value={draft.tagsInput}
                  onChange={(e) => setDraft((prev) => ({ ...prev, tagsInput: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="project-url" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Project URL (optional)
                </label>
                <input
                  id="project-url"
                  type="text"
                  maxLength={500}
                  placeholder="https://github.com/..."
                  value={draft.url}
                  onChange={(e) => setDraft((prev) => ({ ...prev, url: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="project-image-url" className="block text-[11px] uppercase tracking-wider text-slate-400">
                Project Image (optional)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload project image"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>{draft.image ? 'Change Image' : 'Choose Image'}</span>
                </button>
                {draft.image && (
                  <>
                    <img
                      src={draft.image}
                      alt="Project preview"
                      className="w-16 h-10 object-cover rounded-lg border border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, image: '' }))}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold uppercase border border-red-500/30 text-red-400 hover:bg-red-500/10"
                    >
                      Remove Image
                    </button>
                  </>
                )}
              </div>
              <input
                id="project-image-url"
                type="text"
                maxLength={500}
                placeholder="Or paste image URL (https://... or /images/...)"
                value={draft.image}
                onChange={(e) => setDraft((prev) => ({ ...prev, image: e.target.value }))}
                className={`w-full px-3 py-1.5 text-[11px] border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving || uploadingImage}
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase border border-slate-500/40 hover:bg-slate-500/10 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {(saving || uploadingImage) && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {uploadingImage
                    ? 'Uploading...'
                    : saving
                      ? 'Saving...'
                      : editingIndex !== null
                        ? 'Update Project'
                        : 'Save Project'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedProject && (
        <div
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-[fade-in_0.2s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-xl w-full p-6 sm:p-8 border backdrop-blur-xl shadow-2xl ${modalBgClass}`}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Close project details"
              className="absolute top-5 right-5 text-slate-400 hover:text-amber-500 transition-colors p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className={`p-3 rounded-xl border ${theme === 'bot' ? 'border-green-700 bg-green-950/30 text-green-400 rounded-none' : 'border-amber-500/30 bg-amber-500/10 text-amber-500'}`}>
                {renderProjectIcon(selectedProject, 'w-6 h-6')}
              </div>
              <div>
                <span className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>
                  // ARSENAL_PROJECT
                </span>
                <h3 className="text-2xl font-black">{selectedProject.title}</h3>
              </div>
            </div>

            {selectedProject.image && (
              <div className={`h-52 w-full rounded-2xl overflow-hidden mb-5 border ${selectedProject.imageBg || 'bg-slate-900'} ${theme === 'bot' ? 'border-green-900 rounded-none' : 'border-slate-700/40'}`}>
                <img
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <p className={`text-sm leading-relaxed mb-5 ${theme === 'bot' ? 'text-green-600' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
              {selectedProject.desc}
            </p>

            <div className="flex flex-wrap gap-2 mb-6">
              {(selectedProject.tags || []).map((tag) => (
                <span
                  key={tag}
                  className={`text-xs px-2.5 py-1 border font-mono ${theme === 'bot' ? 'text-green-400 bg-green-950/30 border-green-800 rounded-none' : (theme === 'light' ? 'text-amber-700 bg-amber-50 border-amber-200 rounded-lg' : 'text-amber-300 bg-amber-900/20 border-amber-800/40 rounded-lg')}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                theme={theme}
                variant="primary"
                icon={Mail}
                className="flex-1"
                onClick={() => {
                  setSelectedProject(null);
                  scrollToContact();
                }}
              >
                {theme === 'bot' ? 'REQUEST_COLLAB' : 'Request Demo / Collaborate'}
              </Button>
              <Button
                type="button"
                theme={theme}
                variant="secondary"
                onClick={() => setSelectedProject(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
