import React, { useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  ClipboardList,
  Code2,
  Loader2,
  Milestone,
  Pencil,
  Plus,
  Sparkles,
  Terminal,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { JOURNEY_ICON_OPTIONS, JOURNEY_TIMELINE } from './data/journeyTimelineData';

const ICON_MAP = {
  Code2,
  Terminal,
  ClipboardList,
  Trophy,
  Sparkles,
  Building2,
  Award,
  Milestone,
};

const EMPTY_MILESTONE_DRAFT = {
  date: '',
  title: '',
  tag: '',
  desc: '',
  iconName: 'Milestone',
};

export const JourneyTimeline = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const timelineEvents = cms?.siteContent?.legacyJourney?.items || JOURNEY_TIMELINE;

  const [showModal, setShowModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [draft, setDraft] = useState(EMPTY_MILESTONE_DRAFT);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving Journey Timeline changes requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const persistTimeline = async (nextItems, summary) => {
    await saveAdminSiteSection('legacyJourney', {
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
    setDraft(EMPTY_MILESTONE_DRAFT);
    setShowModal(true);
  };

  const openEditModal = (evt, idx) => {
    setErrorMsg('');
    setEditingIndex(idx);
    setDraft({
      date: evt.date || '',
      title: evt.title || '',
      tag: evt.tag || '',
      desc: evt.desc || '',
      iconName: evt.iconName || 'Milestone',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingIndex(null);
  };

  const normalizeItems = (list) =>
    list.map((item, idx) => ({
      id: item.id ?? idx + 1,
      date: item.date,
      title: item.title,
      desc: item.desc,
      tag: item.tag,
      iconName: item.iconName || 'Milestone',
    }));

  const handleSaveMilestone = async (e) => {
    e.preventDefault();
    if (!draft.date.trim() || !draft.title.trim() || !draft.tag.trim() || !draft.desc.trim()) {
      setErrorMsg('Please fill in date, title, tag, and description.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const existing = normalizeItems(timelineEvents);

      if (editingIndex !== null) {
        const target = existing[editingIndex];
        const updated = {
          id: target?.id ?? `milestone-${Date.now()}`,
          date: draft.date.trim(),
          title: draft.title.trim(),
          tag: draft.tag.trim(),
          desc: draft.desc.trim(),
          iconName: draft.iconName || 'Milestone',
        };
        const nextItems = existing.map((item, idx) => (idx === editingIndex ? updated : item));
        await persistTimeline(nextItems, `Updated milestone "${updated.title}"`);
        setDraft(EMPTY_MILESTONE_DRAFT);
        closeModal();
        setStatusMsg(`Updated milestone "${updated.title}".`);
      } else {
        const created = {
          id: `milestone-${Date.now()}`,
          date: draft.date.trim(),
          title: draft.title.trim(),
          tag: draft.tag.trim(),
          desc: draft.desc.trim(),
          iconName: draft.iconName || 'Milestone',
        };
        await persistTimeline([...existing, created], `Added milestone "${created.title}"`);
        setDraft(EMPTY_MILESTONE_DRAFT);
        closeModal();
        setStatusMsg(`Added milestone "${created.title}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingIndex !== null ? 'Failed to update milestone.' : 'Failed to add milestone.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMilestone = async (index) => {
    if (!isSuperAdmin || timelineEvents.length <= 1) return;
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const removed = timelineEvents[index];
      const nextItems = normalizeItems(timelineEvents.filter((_, idx) => idx !== index));
      await persistTimeline(nextItems, `Removed milestone "${removed?.title || index + 1}"`);
      setStatusMsg(`Removed milestone "${removed?.title || index + 1}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to remove milestone.'));
    } finally {
      setSaving(false);
    }
  };

  const lineBg = theme === 'bot' ? 'bg-green-800' : 'bg-amber-500/20';
  const glowColor =
    theme === 'bot'
      ? 'rgba(34,197,94,0.3)'
      : theme === 'light'
        ? 'rgba(145,0,0,0.2)'
        : 'rgba(145,0,0,0.35)';

  const modalClass =
    theme === 'bot'
      ? 'border-green-700 bg-black text-green-400 font-mono rounded-none'
      : theme === 'light'
        ? 'border-slate-200 bg-white text-slate-900 rounded-2xl'
        : 'border-slate-700 bg-slate-950 text-white rounded-2xl';

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-300 bg-white text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-700 bg-slate-900 text-white rounded-xl focus:border-amber-500';

  return (
    <div className="relative max-w-4xl mx-auto py-8 px-4">
      {isSuperAdmin && (
        <div className="mb-10 space-y-3">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Add Milestone</span>
            </button>
          </div>

          {errorMsg && (
            <div role="alert" className="max-w-xl mx-auto p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs text-center">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div role="status" className="max-w-xl mx-auto p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
        </div>
      )}

      <div className="relative py-8">
        {/* Timeline line */}
        <div className={`absolute left-4 md:left-1/2 top-0 bottom-0 w-[2px] -translate-x-1/2 ${lineBg} hidden sm:block`} />

        <div className="space-y-12 relative">
          {timelineEvents.map((evt, idx) => {
            const IconComponent = ICON_MAP[evt.iconName] || Milestone;
            const isEven = idx % 2 === 0;

            return (
              <div key={evt.id ?? `${evt.title}-${idx}`} className="flex flex-col sm:flex-row items-start sm:justify-between relative group">
                {/* Timeline dot */}
                <div
                  className={`absolute left-4 md:left-1/2 top-1.5 w-6 h-6 rounded-full border-2 -translate-x-1/2 flex items-center justify-center z-10 transition-all duration-300 group-hover:scale-110 ${theme === 'bot'
                    ? 'border-green-500 bg-black text-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]'
                    : (theme === 'light'
                      ? 'border-amber-600 bg-white text-amber-600 shadow-md'
                      : 'border-amber-500 bg-slate-900 text-amber-400 shadow-[0_0_15px_rgba(145,0,0,0.45)]')
                    }`}
                  style={{ boxShadow: `0 0 12px ${glowColor}` }}
                >
                  <div className={`w-2 h-2 rounded-full ${theme === 'bot' ? 'bg-green-500' : 'bg-amber-500'}`} />
                </div>

                {/* Grid content columns */}
                <div className={`w-full sm:w-[45%] pl-12 sm:pl-0 ${isEven ? 'sm:text-right' : 'sm:order-2 sm:text-left'}`}>
                  <span className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${theme === 'bot'
                    ? 'bg-green-950/40 text-green-400 border border-green-800 font-mono'
                    : (theme === 'light'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20')
                    }`}>
                    {evt.date} &bull; {evt.tag}
                  </span>

                  <h4 className={`text-lg font-extrabold flex items-center gap-2 ${isEven ? 'sm:justify-end' : 'sm:justify-start'
                    } ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                    }`}>
                    {!isEven && <IconComponent className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                    {evt.title}
                    {isEven && <IconComponent className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                  </h4>

                  <p className={`mt-2 text-sm leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')
                    }`}>
                    {evt.desc}
                  </p>

                  {isSuperAdmin && (
                    <div className={`mt-3 flex flex-wrap gap-2 ${isEven ? 'sm:justify-end' : 'sm:justify-start'}`}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditModal(evt, idx)}
                        aria-label={`Edit milestone ${evt.title}`}
                        className="px-2.5 py-1 text-[10px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      {timelineEvents.length > 1 && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleRemoveMilestone(idx)}
                          aria-label={`Remove milestone ${evt.title}`}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Spacer on the opposite side to balance grid */}
                <div className="hidden sm:block sm:w-[45%]" />
              </div>
            );
          })}
        </div>
      </div>

      {/* Superadmin Add / Edit Milestone Modal */}
      {isSuperAdmin && showModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveMilestone}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg border p-6 space-y-4 shadow-2xl ${modalClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingIndex !== null ? 'Edit Journey Milestone' : 'Add Journey Milestone'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close milestone dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-amber-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="journey-date" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Date
                </label>
                <input
                  id="journey-date"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g. September 2026"
                  value={draft.date}
                  onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="journey-tag" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Tag
                </label>
                <input
                  id="journey-tag"
                  type="text"
                  required
                  maxLength={60}
                  placeholder="e.g. Hackathon"
                  value={draft.tag}
                  onChange={(e) => setDraft((prev) => ({ ...prev, tag: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="journey-title" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Milestone Title
                </label>
                <input
                  id="journey-title"
                  type="text"
                  required
                  maxLength={140}
                  placeholder="e.g. Annual Tech Summit"
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="journey-icon" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Icon
                </label>
                <select
                  id="journey-icon"
                  value={draft.iconName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, iconName: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                >
                  {JOURNEY_ICON_OPTIONS.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="journey-desc" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Description
              </label>
              <textarea
                id="journey-desc"
                required
                rows={3}
                maxLength={1000}
                placeholder="Describe this milestone..."
                value={draft.desc}
                onChange={(e) => setDraft((prev) => ({ ...prev, desc: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase border border-slate-500/40 hover:bg-slate-500/10 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {saving ? 'Saving...' : editingIndex !== null ? 'Update Milestone' : 'Save Milestone'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
