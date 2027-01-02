import React, { useCallback, useEffect, useState } from 'react';
import { Link2, Save, Trophy, Users } from 'lucide-react';
import { fetchAdminProfiles, updateAdminProfile } from '../../api/team';
import { useTeam } from '../../context/teamState';
import { resolveAchievementImageUrl } from '../../shared/utils/navigation';
import AchievementListEditor from '../team/AchievementListEditor';

const ROLE_GROUP_OPTIONS = ['', 'Chief Lead', 'Lead', 'Jr.', 'Member'];
const LEAD_ROLE_OPTIONS = [
  'President',
  'Technical Lead',
  'Command Lead',
  'Documentation Lead',
  'Event Lead',
  'Research Lead',
  'Legal Lead',
  'Accountability Lead',
  'Finance Lead',
  'Media Lead',
];
const STATUS_OPTIONS = ['Active', 'Past'];
const ROLE_GROUP_COMPAT_ERROR = /expected one of\s*"Chief Lead"\s*\|\s*"Lead"\s*\|\s*"Jr\."/i;

function normalizeAchievements(list) {
  return Array.isArray(list)
    ? list.map((a) => ({
        title: typeof a?.title === 'string' ? a.title : '',
        desc: typeof a?.desc === 'string' ? a.desc : '',
        image: typeof a?.image === 'string' ? a.image : '',
      }))
    : [];
}

export default function AdminProfilesPanel({
  users = [],
  theme = 'dark',
  onSessionExpired,
  onSuccess,
  onError,
}) {
  const { refreshTeam } = useTeam();
  const [profiles, setProfiles] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [expandedAchId, setExpandedAchId] = useState(null);
  const [achDrafts, setAchDrafts] = useState({});
  const [savingAchId, setSavingAchId] = useState(null);
  const [uploadingAchPhoto, setUploadingAchPhoto] = useState(false);

  const loadProfiles = useCallback(async () => {
    try {
      const data = await fetchAdminProfiles();
      const list = data?.profiles || [];
      setProfiles(list);
      setDrafts(
        Object.fromEntries(
          list.map((p) => [
            p.id,
            {
              userId: p.userId || '',
              role: p.role || '',
              roleGroup: p.roleGroup || (p.status !== 'Past' ? 'Member' : ''),
              category: p.category || '',
              status: p.status || 'Active',
              featured: Boolean(p.featured),
            },
          ]),
        ),
      );
      setAchDrafts(
        Object.fromEntries(
          list.map((p) => [p.id, normalizeAchievements(p.personalAchievements)]),
        ),
      );
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      if (onError) onError(err?.message || 'Failed to load team profiles.');
    } finally {
      setLoading(false);
    }
  }, [onError, onSessionExpired]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const updateDraft = (profileId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [profileId]: {
        ...prev[profileId],
        [field]: value,
      },
    }));
  };

  const handleSave = async (profile) => {
    const draft = drafts[profile.id];
    if (!draft) return;
    setSavingId(profile.id);
    if (onError) onError('');
    if (onSuccess) onSuccess('');

    try {
      const payload = {
        userId: draft.userId ? draft.userId : null,
        role: draft.role.trim(),
        roleGroup: draft.roleGroup ? draft.roleGroup : null,
        category: draft.category.trim(),
        status: draft.status,
        featured: Boolean(draft.featured),
      };
      let usedMemberCompat = false;
      try {
        await updateAdminProfile(profile.id, payload);
      } catch (innerErr) {
        if (
          payload.roleGroup === 'Member' &&
          ROLE_GROUP_COMPAT_ERROR.test(innerErr?.message || '')
        ) {
          await updateAdminProfile(profile.id, { ...payload, roleGroup: null });
          usedMemberCompat = true;
        } else {
          throw innerErr;
        }
      }
      await loadProfiles();
      await refreshTeam();
      if (onSuccess) {
        onSuccess(
          usedMemberCompat
            ? `Updated profile #${profile.id} (${profile.name}) as Member.`
            : `Updated profile #${profile.id} (${profile.name}).`,
        );
      }
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      if (onError) onError(err?.message || 'Unable to update team profile.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveAchievements = async (profile) => {
    const cleaned = (achDrafts[profile.id] || []).map((item) => ({
      title: item.title.trim(),
      desc: item.desc.trim(),
      image: resolveAchievementImageUrl(item.image),
    }));
    const incompleteIdx = cleaned.findIndex((item) => !item.title || !item.desc);
    if (incompleteIdx !== -1) {
      if (onError) {
        onError(
          `Please fill in both title and description for Achievement #${incompleteIdx + 1} (${profile.name}).`,
        );
      }
      return;
    }

    setSavingAchId(profile.id);
    if (onError) onError('');
    if (onSuccess) onSuccess('');

    try {
      await updateAdminProfile(profile.id, { personalAchievements: cleaned });
      await loadProfiles();
      await refreshTeam();
      setExpandedAchId(null);
      if (onSuccess) {
        onSuccess(`Saved achievement photos for #${profile.id} (${profile.name}).`);
      }
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      if (/Unrecognized key:\s*"personalAchievements"/i.test(err?.message || '')) {
        if (onError) {
          onError(
            'Editing another member’s achievements requires the updated backend to be deployed on Render (latest commit on main).',
          );
        }
        return;
      }
      if (onError) onError(err?.message || 'Unable to save achievements.');
    } finally {
      setSavingAchId(null);
    }
  };

  const cardClass =
    theme === 'bot'
      ? 'bg-black/90 border-green-900 rounded-none text-green-400 font-mono'
      : theme === 'light'
        ? 'bg-white/95 border-slate-200 rounded-2xl text-slate-900 shadow-lg'
        : 'bg-slate-900/90 border-slate-800 rounded-2xl text-white shadow-xl';

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-200 bg-white text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-700 bg-slate-950 text-white rounded-xl focus:border-amber-500';

  const rowClass =
    theme === 'bot'
      ? 'border-green-900 bg-green-950/15'
      : theme === 'light'
        ? 'border-slate-200 bg-slate-50 rounded-xl'
        : 'border-slate-800 bg-slate-950/50 rounded-xl';

  const mutedText = theme === 'bot' ? 'text-green-700' : 'text-slate-400';

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      String(p.id) === q ||
      (p.linkedUser?.username || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className={`p-6 border space-y-4 ${cardClass}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-bold uppercase tracking-wider">
            Team Profiles &amp; Account Linking
          </h2>
        </div>

        <input
          type="text"
          aria-label="Filter team profiles"
          placeholder="Search profile name, id, role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`px-3 py-1.5 text-xs border focus:outline-none sm:w-64 ${inputClass}`}
        />
      </div>

      {loading ? (
        <p className={`text-xs ${mutedText}`}>Loading team profiles...</p>
      ) : filtered.length === 0 ? (
        <p className={`text-xs ${mutedText}`}>No team profiles match your filter.</p>
      ) : (
        <div className="space-y-3 max-h-[30rem] overflow-y-auto pr-1">
          {filtered.map((profile) => {
            const draft = drafts[profile.id] || {};
            return (
              <div key={profile.id} className={`p-4 border space-y-3 ${rowClass}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">
                      #{profile.id} · {profile.name}
                    </div>
                    <div className={`text-[11px] ${mutedText}`}>
                      {profile.linkedUser
                        ? `Linked to @${profile.linkedUser.username} (${profile.linkedUser.displayName})`
                        : 'Not linked to any account'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedAchId((prev) => (prev === profile.id ? null : profile.id))
                      }
                      aria-label={`Manage achievements for ${profile.name}`}
                      className="px-2.5 py-1 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center gap-1"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>
                        Achievements ({normalizeAchievements(profile.personalAchievements).length})
                      </span>
                    </button>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        aria-label={`Featured for ${profile.name}`}
                        checked={Boolean(draft.featured)}
                        onChange={(e) => updateDraft(profile.id, 'featured', e.target.checked)}
                      />
                      <span>Featured</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      <Users className="w-3 h-3 inline mr-1" />
                      Linked Account
                    </label>
                    <select
                      aria-label={`Linked account for ${profile.name}`}
                      value={draft.userId || ''}
                      onChange={(e) => updateDraft(profile.id, 'userId', e.target.value)}
                      className={`w-full px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                    >
                      <option value="">Unlinked</option>
                      {users.map((account) => (
                        <option key={account.id} value={account.id}>
                          @{account.username} ({account.displayName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      {draft.roleGroup === 'Lead' ? 'Lead Role' : 'Role'}
                    </label>
                    {draft.roleGroup === 'Lead' ? (
                      <select
                        aria-label={`Lead role for ${profile.name}`}
                        value={draft.role || ''}
                        onChange={(e) => updateDraft(profile.id, 'role', e.target.value)}
                        className={`w-full px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                      >
                        <option value="">Select Lead role...</option>
                        {draft.role && !LEAD_ROLE_OPTIONS.includes(draft.role) && (
                          <option value={draft.role}>{draft.role}</option>
                        )}
                        {LEAD_ROLE_OPTIONS.map((leadRole) => (
                          <option key={leadRole} value={leadRole}>
                            {leadRole}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        aria-label={`Role for ${profile.name}`}
                        value={draft.role || ''}
                        onChange={(e) => updateDraft(profile.id, 'role', e.target.value)}
                        className={`w-full px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                      />
                    )}
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Role Group
                    </label>
                    <select
                      aria-label={`Role group for ${profile.name}`}
                      value={draft.roleGroup || ''}
                      onChange={(e) => updateDraft(profile.id, 'roleGroup', e.target.value)}
                      className={`w-full px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                    >
                      {ROLE_GROUP_OPTIONS.map((grp) => (
                        <option key={grp || 'none'} value={grp}>
                          {grp || 'None'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Category
                    </label>
                    <input
                      type="text"
                      aria-label={`Category for ${profile.name}`}
                      value={draft.category || ''}
                      onChange={(e) => updateDraft(profile.id, 'category', e.target.value)}
                      className={`w-full px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] uppercase tracking-wider mb-1 ${mutedText}`}>
                      Status
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label={`Status for ${profile.name}`}
                        value={draft.status || 'Active'}
                        onChange={(e) => updateDraft(profile.id, 'status', e.target.value)}
                        className={`flex-1 px-2.5 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={savingId === profile.id}
                        onClick={() => handleSave(profile)}
                        className="px-3 py-1.5 text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white rounded-lg inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                  </div>
                </div>

                {expandedAchId === profile.id && (
                  <div className="pt-3 mt-3 border-t border-slate-700/30 space-y-3">
                    <AchievementListEditor
                      achievements={achDrafts[profile.id] || []}
                      onChange={(nextList) =>
                        setAchDrafts((prev) => ({ ...prev, [profile.id]: nextList }))
                      }
                      onUploadingChange={setUploadingAchPhoto}
                      theme={theme}
                      onSessionExpired={onSessionExpired}
                      idPrefix={`admin-ach-${profile.id}`}
                      heading={`Achievements & Photos · ${profile.name}`}
                      disabled={savingAchId === profile.id}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={savingAchId === profile.id || uploadingAchPhoto}
                        onClick={() => setExpandedAchId(null)}
                        className="px-3 py-1.5 text-xs font-bold uppercase border border-slate-600/50 rounded-lg hover:bg-slate-800/40 disabled:opacity-50"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        disabled={savingAchId === profile.id || uploadingAchPhoto}
                        onClick={() => handleSaveAchievements(profile)}
                        className="px-3.5 py-1.5 text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>
                          {uploadingAchPhoto
                            ? 'Uploading Photo...'
                            : savingAchId === profile.id
                              ? 'Saving...'
                              : 'Save Achievements'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
