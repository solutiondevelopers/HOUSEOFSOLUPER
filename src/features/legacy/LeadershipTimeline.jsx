import React, { useState } from 'react';
import { Activity, CheckCircle2, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { LEADERSHIP_TIMELINE } from './data/leadershipTimelineData';

const EMPTY_ERA_DRAFT = {
  year: '',
  leader: '',
  role: 'President',
  desc: '',
};

export const LeadershipTimeline = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isSuperAdmin = user?.role === 'SUPERADMIN';
  const eras = cms?.siteContent?.legacyEras?.items || LEADERSHIP_TIMELINE;

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [eraDraft, setEraDraft] = useState(EMPTY_ERA_DRAFT);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving new eras requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const persistEras = async (nextItems, summary) => {
    await saveAdminSiteSection('legacyEras', {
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
    setEraDraft(EMPTY_ERA_DRAFT);
    setShowAddModal(true);
  };

  const openEditModal = (item, idx) => {
    setErrorMsg('');
    setEditingIndex(idx);
    setEraDraft({
      year: item.year || '',
      leader: item.leader || '',
      role: item.role || 'President',
      desc: item.desc || '',
    });
    setShowAddModal(true);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingIndex(null);
  };

  const handleSaveEra = async (e) => {
    e.preventDefault();
    if (!eraDraft.year.trim() || !eraDraft.leader.trim() || !eraDraft.role.trim() || !eraDraft.desc.trim()) {
      setErrorMsg('Please fill in Era period, leader name(s), role, and description.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const normalizedExisting = eras.map((item, idx) => ({
        id: item.id ?? idx + 1,
        year: item.year,
        leader: item.leader,
        role: item.role,
        desc: item.desc,
      }));

      if (editingIndex !== null) {
        const target = normalizedExisting[editingIndex];
        const updatedEra = {
          id: target?.id ?? `era-${Date.now()}`,
          year: eraDraft.year.trim(),
          leader: eraDraft.leader.trim(),
          role: eraDraft.role.trim(),
          desc: eraDraft.desc.trim(),
        };
        const nextItems = normalizedExisting.map((item, idx) =>
          idx === editingIndex ? updatedEra : item,
        );
        await persistEras(nextItems, `Updated era "${updatedEra.year}"`);
        setEraDraft(EMPTY_ERA_DRAFT);
        closeModal();
        setStatusMsg(`Updated era "${updatedEra.year}".`);
      } else {
        const newEra = {
          id: `era-${Date.now()}`,
          year: eraDraft.year.trim(),
          leader: eraDraft.leader.trim(),
          role: eraDraft.role.trim(),
          desc: eraDraft.desc.trim(),
        };
        await persistEras([newEra, ...normalizedExisting], `Added era "${newEra.year}"`);
        setEraDraft(EMPTY_ERA_DRAFT);
        closeModal();
        setStatusMsg(`Added new era "${newEra.year}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingIndex !== null ? 'Failed to update era.' : 'Failed to add new era.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveEra = async (index) => {
    if (!isSuperAdmin || eras.length <= 1) return;
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const removed = eras[index];
      const nextItems = eras
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({
          id: item.id ?? idx + 1,
          year: item.year,
          leader: item.leader,
          role: item.role,
          desc: item.desc,
        }));
      await persistEras(nextItems, `Removed era "${removed?.year || index + 1}"`);
      setStatusMsg(`Removed era "${removed?.year || index + 1}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to remove era.'));
    } finally {
      setSaving(false);
    }
  };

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
    <div className={`mb-16 sm:mb-24 p-4 sm:p-8 rounded-2xl sm:rounded-3xl border relative overflow-hidden ${theme === 'bot' ? 'bg-black/50 border-green-900 rounded-none' : (theme === 'light' ? 'bg-white/50 border-slate-200' : 'bg-slate-900/50 border-slate-800')}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8 sm:mb-12">
        <h3 className={`text-xl sm:text-2xl font-bold flex items-center gap-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
          <Activity className="w-5 h-5 sm:w-6 sm:h-6" /> Presidential Map
        </h3>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Era</span>
          </button>
        )}
      </div>

      {isSuperAdmin && errorMsg && (
        <div role="alert" className="mb-6 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs">
          {errorMsg}
        </div>
      )}

      {isSuperAdmin && statusMsg && (
        <div role="status" className="mb-6 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="relative">
        <div className={`absolute left-3 sm:left-4 top-0 bottom-0 w-0.5 ${theme === 'bot' ? 'bg-green-900' : 'bg-slate-700'}`}></div>
        <div className="space-y-8 sm:space-y-12">
          {eras.map((item, idx) => (
            <div key={item.id ?? `${item.year}-${idx}`} className="relative pl-8 sm:pl-12">
              <div className={`absolute left-[7px] sm:left-[11px] top-1.5 w-3 h-3 rounded-full border-2 ${theme === 'bot' ? 'bg-black border-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-slate-900 border-amber-500'}`}></div>
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-2">
                <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                  <span className={`text-xs sm:text-sm font-bold px-2 py-0.5 rounded w-fit ${theme === 'bot' ? 'bg-green-900/30 text-green-400 font-mono' : 'bg-amber-600/10 text-amber-500'}`}>{item.year}</span>
                  <h4 className={`text-base sm:text-lg font-bold ${theme === 'bot' ? 'text-white' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>{item.leader}</h4>
                  <span className={`text-xs sm:text-sm ${theme === 'bot' ? 'text-green-700' : 'text-slate-500'}`}>// {item.role}</span>
                </div>

                {isSuperAdmin && (
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => openEditModal(item, idx)}
                      aria-label={`Edit era ${item.year}`}
                      className="px-2.5 py-1 text-[10px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {eras.length > 1 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleRemoveEra(idx)}
                        aria-label={`Remove era ${item.year}`}
                        className="px-2.5 py-1 text-[10px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <p className={`${theme === 'bot' ? 'text-green-800 font-mono text-xs sm:text-sm' : 'text-slate-400 text-xs sm:text-sm'}`}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Superadmin Add / Edit Era Modal */}
      {isSuperAdmin && showAddModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEra}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg border p-6 space-y-4 shadow-2xl ${modalClass}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingIndex !== null ? 'Edit Era in Legacy Map' : 'Add New Era to Legacy Map'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close era dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-amber-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="legacy-era-year" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Era Title &amp; Period
              </label>
              <input
                id="legacy-era-year"
                type="text"
                required
                maxLength={120}
                placeholder="e.g. Era IV President (Jan 2027 - June 2027)"
                value={eraDraft.year}
                onChange={(e) => setEraDraft((prev) => ({ ...prev, year: e.target.value }))}
                className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="legacy-era-leader" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Leader Name(s)
                </label>
                <input
                  id="legacy-era-leader"
                  type="text"
                  required
                  maxLength={160}
                  placeholder="e.g. Aarav Kulkarni & Meera Joshi"
                  value={eraDraft.leader}
                  onChange={(e) => setEraDraft((prev) => ({ ...prev, leader: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="legacy-era-role" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                  Role
                </label>
                <input
                  id="legacy-era-role"
                  type="text"
                  required
                  maxLength={100}
                  placeholder="President"
                  value={eraDraft.role}
                  onChange={(e) => setEraDraft((prev) => ({ ...prev, role: e.target.value }))}
                  className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="legacy-era-desc" className="block text-[11px] uppercase tracking-wider mb-1 text-slate-400">
                Description
              </label>
              <textarea
                id="legacy-era-desc"
                required
                rows={3}
                maxLength={1000}
                placeholder="Key milestones and vision for this leadership era..."
                value={eraDraft.desc}
                onChange={(e) => setEraDraft((prev) => ({ ...prev, desc: e.target.value }))}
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
                  {saving ? 'Saving...' : editingIndex !== null ? 'Update Era' : 'Save Era'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
