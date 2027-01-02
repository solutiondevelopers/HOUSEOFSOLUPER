import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
  Upload,
  UserPen,
  X,
} from 'lucide-react';
import {
  fetchMyProfile,
  updateAdminProfile,
  updateMyProfile,
  uploadMyProfilePhoto,
} from '../../api/team';
import { useAuth } from '../../context/authState';
import { useTeam } from '../../context/teamState';
import { prepareProfilePhoto } from '../../shared/utils/imageUpload';
import { isRenderableImageUrl, resolveAchievementImageUrl } from '../../shared/utils/navigation';
import AchievementListEditor from '../team/AchievementListEditor';

const DEFAULT_CORE_COMPETENCIES = [
  'System Architecture',
  'Agile',
  'Problem Solving',
  'Team Leadership',
];
const MAX_CORE_COMPETENCIES = 20;

const TEAM_SECTION_OPTIONS = [
  { value: 'Member', label: 'Member' },
  { value: 'Jr.', label: 'Jr. Solupers' },
  { value: 'Lead', label: 'Lead Solupers' },
  { value: 'Chief Lead', label: 'Chief Lead Solupers' },
  { value: 'Past', label: 'Past Solupers' },
];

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

function getInitialLeadRole(profile) {
  const currentRole = typeof profile?.role === 'string' ? profile.role.trim() : '';
  return LEAD_ROLE_OPTIONS.includes(currentRole) ? currentRole : '';
}

const ROLE_GROUP_COMPAT_ERROR = /expected one of\s*"Chief Lead"\s*\|\s*"Lead"\s*\|\s*"Jr\."/i;

function getTeamSectionFromProfile(profile) {
  if (!profile) return 'Lead';
  if (profile.status === 'Past') return 'Past';
  if (profile.roleGroup === 'Chief Lead') return 'Chief Lead';
  if (profile.roleGroup === 'Jr.') return 'Jr.';
  if (profile.roleGroup === 'Member' || !profile.roleGroup) return 'Member';
  return 'Lead';
}

function resolveTeamSectionPatch(teamSection) {
  if (teamSection === 'Past') {
    return { status: 'Past' };
  }
  return { status: 'Active', roleGroup: teamSection };
}

function sanitizeSocialInput(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return trimmed === '#' ? '' : trimmed;
}

function getInitialCompetencies(profile) {
  if (Array.isArray(profile?.coreCompetencies)) {
    return profile.coreCompetencies.filter((c) => typeof c === 'string' && c.trim());
  }
  return [...DEFAULT_CORE_COMPETENCIES];
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

function mapProfileToForm(profile) {
  return {
    name: profile?.name || '',
    location: profile?.location || '',
    bio: profile?.bio || '',
    teamSection: getTeamSectionFromProfile(profile),
    leadRole: getInitialLeadRole(profile),
    skills: Array.isArray(profile?.skills)
      ? profile.skills.map((s) => ({
          name: s?.name || '',
          level: Number.isFinite(Number(s?.level)) ? Number(s.level) : 80,
        }))
      : [],
    coreCompetencies: getInitialCompetencies(profile),
    social: {
      github: sanitizeSocialInput(profile?.social?.github),
      linkedin: sanitizeSocialInput(profile?.social?.linkedin),
      twitter: sanitizeSocialInput(profile?.social?.twitter),
    },
    personalAchievements: Array.isArray(profile?.personalAchievements)
      ? profile.personalAchievements.map((a) => ({
          title: a?.title || '',
          desc: a?.desc || '',
          image: typeof a?.image === 'string' ? a.image : '',
        }))
      : [],
  };
}

export default function MemberProfileEditor({
  theme = 'dark',
  onSessionExpired,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshTeam } = useTeam();
  const isSuperAdmin = user?.role === 'SUPERADMIN';

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(() => mapProfileToForm(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingAchPhoto, setUploadingAchPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [newCompetency, setNewCompetency] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [warningMsg, setWarningMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const previewUrlRef = useRef('');

  const clearPendingPreview = useCallback(() => {
    if (previewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
    setPendingPhoto(null);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchMyProfile()
      .then((data) => {
        if (!active) return;
        const loaded = data?.profile || null;
        setProfile(loaded);
        setForm(mapProfileToForm(loaded));
      })
      .catch(async (err) => {
        if (!active) return;
        if (err?.status === 401 && onSessionExpired) {
          await onSessionExpired();
          return;
        }
        setErrorMsg(err?.message || 'Unable to load your team profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onSessionExpired]);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const prepared = await prepareProfilePhoto(file);
      if (previewUrlRef.current && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      previewUrlRef.current = prepared.previewUrl;
      setPendingPhoto(prepared);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to prepare selected photo.');
    }
  };

  const handlePhotoUpload = async () => {
    if (!pendingPhoto?.blob) return null;
    setUploadingPhoto(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await uploadMyProfilePhoto(pendingPhoto.blob);
      const updated = res?.profile || null;
      if (updated) {
        setProfile(updated);
      }
      clearPendingPreview();
      await refreshTeam();
      setSuccessMsg('Profile photo uploaded and updated.');
      return updated;
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return null;
      }
      setErrorMsg(err?.message || 'Failed to upload profile photo.');
      return null;
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setWarningMsg('');
    setSuccessMsg('');
    setSaving(true);

    try {
      if (pendingPhoto?.blob) {
        const uploaded = await handlePhotoUpload();
        if (!uploaded) {
          setSaving(false);
          return;
        }
      }

      const initialCompetencies = getInitialCompetencies(profile);
      const competenciesChanged = !arraysEqual(form.coreCompetencies, initialCompetencies);
      const initialTeamSection = getTeamSectionFromProfile(profile);
      const teamSectionChanged = form.teamSection !== initialTeamSection;
      const initialLeadRole = getInitialLeadRole(profile);
      const leadRoleChanged =
        isSuperAdmin &&
        form.teamSection === 'Lead' &&
        Boolean(form.leadRole) &&
        form.leadRole !== initialLeadRole;

      const basePayload = {
        name: form.name.trim(),
        location: form.location.trim(),
        bio: form.bio.trim(),
        skills: form.skills.map((s) => ({
          name: s.name.trim(),
          level: Number(s.level),
        })),
        social: {
          github: form.social.github.trim(),
          linkedin: form.social.linkedin.trim(),
          twitter: form.social.twitter.trim(),
        },
        personalAchievements: form.personalAchievements.map((a) => ({
          title: a.title.trim(),
          desc: a.desc.trim(),
          image: resolveAchievementImageUrl(a.image),
        })),
      };

      const fullPayload = {
        ...basePayload,
        ...(competenciesChanged ? { coreCompetencies: form.coreCompetencies } : {}),
        ...(teamSectionChanged ? { teamSection: form.teamSection } : {}),
        ...(leadRoleChanged ? { leadRole: form.leadRole } : {}),
      };

      let res;
      let skippedCompetencies = false;
      let skippedTeamSection = false;
      let skippedLeadRole = false;
      let updatedFromAdmin = null;
      const attemptPayload = { ...fullPayload };

      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          res = await updateMyProfile(attemptPayload);
          break;
        } catch (innerErr) {
          const msg = innerErr?.message || '';
          if (
            Object.prototype.hasOwnProperty.call(attemptPayload, 'coreCompetencies') &&
            /Unrecognized key:\s*"coreCompetencies"/i.test(msg)
          ) {
            delete attemptPayload.coreCompetencies;
            skippedCompetencies = true;
            continue;
          }
          if (
            Object.prototype.hasOwnProperty.call(attemptPayload, 'teamSection') &&
            /Unrecognized key:\s*"teamSection"/i.test(msg)
          ) {
            delete attemptPayload.teamSection;
            skippedTeamSection = true;
            continue;
          }
          if (
            Object.prototype.hasOwnProperty.call(attemptPayload, 'leadRole') &&
            /Unrecognized key:\s*"leadRole"/i.test(msg)
          ) {
            delete attemptPayload.leadRole;
            skippedLeadRole = true;
            continue;
          }
          throw innerErr;
        }
      }

      if (
        ((skippedTeamSection && (user?.role === 'ADMIN' || isSuperAdmin)) ||
          (skippedLeadRole && isSuperAdmin)) &&
        profile?.id
      ) {
        const adminPatch = {
          ...(skippedTeamSection && (user?.role === 'ADMIN' || isSuperAdmin)
            ? resolveTeamSectionPatch(form.teamSection)
            : {}),
          ...(skippedLeadRole && isSuperAdmin && form.leadRole ? { role: form.leadRole } : {}),
        };
        let adminRes;
        try {
          adminRes = await updateAdminProfile(profile.id, adminPatch);
        } catch (innerErr) {
          if (
            adminPatch.roleGroup === 'Member' &&
            ROLE_GROUP_COMPAT_ERROR.test(innerErr?.message || '')
          ) {
            adminRes = await updateAdminProfile(profile.id, { ...adminPatch, roleGroup: null });
          } else {
            throw innerErr;
          }
        }
        updatedFromAdmin = adminRes?.profile || null;
        if (skippedTeamSection && (user?.role === 'ADMIN' || isSuperAdmin)) {
          skippedTeamSection = false;
        }
        if (skippedLeadRole && isSuperAdmin) {
          skippedLeadRole = false;
        }
      }

      const updated = updatedFromAdmin || res?.profile || null;
      setProfile(updated);
      setForm(mapProfileToForm(updated));
      await refreshTeam();

      const pendingNotes = [];
      if (skippedCompetencies) pendingNotes.push('Core Competencies');
      if (skippedTeamSection) pendingNotes.push('Team Section');
      if (skippedLeadRole) pendingNotes.push('Lead Role');

      setSuccessMsg('Profile changes saved and published to the team pages.');
      if (pendingNotes.length > 0) {
        setWarningMsg(
          `Your other profile edits were saved. To save ${pendingNotes.join(' and ')} too, trigger a Manual Deploy on Render from main.`,
        );
      }
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
      setErrorMsg(err?.message || 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const addSkillRow = () => {
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, { name: '', level: 80 }],
    }));
  };

  const updateSkillRow = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: field === 'level' ? (value === '' ? '' : Number(value)) : value,
            }
          : item,
      ),
    }));
  };

  const removeSkillRow = (index) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((_, idx) => idx !== index),
    }));
  };

  const handleAchievementsChange = (nextAchievements) => {
    setForm((prev) => ({
      ...prev,
      personalAchievements: nextAchievements,
    }));
  };

  const addCompetency = () => {
    const trimmed = newCompetency.trim();
    if (!trimmed) return;
    if (form.coreCompetencies.length >= MAX_CORE_COMPETENCIES) {
      setErrorMsg(`At most ${MAX_CORE_COMPETENCIES} core competencies are allowed.`);
      return;
    }
    if (form.coreCompetencies.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setNewCompetency('');
      return;
    }
    setErrorMsg('');
    setForm((prev) => ({
      ...prev,
      coreCompetencies: [...prev.coreCompetencies, trimmed],
    }));
    setNewCompetency('');
  };

  const removeCompetency = (index) => {
    setForm((prev) => ({
      ...prev,
      coreCompetencies: prev.coreCompetencies.filter((_, idx) => idx !== index),
    }));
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

  const innerBoxClass =
    theme === 'bot'
      ? 'border-green-900 bg-green-950/15'
      : theme === 'light'
        ? 'border-slate-200 bg-slate-50 rounded-xl'
        : 'border-slate-800 bg-slate-950/50 rounded-xl';

  const mutedText = theme === 'bot' ? 'text-green-700' : 'text-slate-400';

  if (loading) {
    return (
      <div className={`p-6 border text-xs ${cardClass}`}>
        Loading your team profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className={`p-6 border space-y-2 ${cardClass}`}>
        <div className="flex items-center gap-2">
          <UserPen className="w-4 h-4 text-amber-500" />
          <h2 className="text-base font-bold uppercase tracking-wider">Edit Profile</h2>
        </div>
        <p className={`text-xs ${mutedText}`}>
          No public team profile is linked to your account yet. Ask an administrator to link your account in the Admin Console.
        </p>
        {errorMsg && (
          <div role="alert" className="text-xs text-red-400">
            {errorMsg}
          </div>
        )}
      </div>
    );
  }

  const activePhotoSrc = pendingPhoto?.previewUrl || profile.image;

  return (
    <form onSubmit={handleSaveProfile} className={`p-6 border space-y-6 ${cardClass}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <UserPen className="w-4 h-4 text-amber-500" />
            <h2 className="text-base font-bold uppercase tracking-wider">Edit Profile</h2>
          </div>
          <p className={`text-xs mt-1 ${mutedText}`}>
            Profile #{profile.id} · {profile.role} · {profile.category} · {profile.status}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/team/${profile.id}`)}
          className={`px-3 py-2 text-xs font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 transition-all ${
            theme === 'bot'
              ? 'border-green-700 text-green-400 hover:bg-green-950/30 rounded-none'
              : 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10 rounded-xl'
          }`}
        >
          <span>View Public Profile</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className={`p-3 border text-xs ${
            theme === 'bot'
              ? 'border-red-700 bg-red-950/40 text-red-400 font-mono'
              : 'border-red-500/30 bg-red-500/10 text-red-400 rounded-xl'
          }`}
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className={`p-3 border text-xs flex items-center gap-2 ${
            theme === 'bot'
              ? 'border-green-700 bg-green-950/30 text-green-400 font-mono'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 rounded-xl'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {warningMsg && (
        <div
          role="status"
          className={`p-3 border text-xs ${
            theme === 'bot'
              ? 'border-yellow-700 bg-yellow-950/30 text-yellow-400 font-mono'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-500 rounded-xl'
          }`}
        >
          {warningMsg}
        </div>
      )}

      {/* Photo Preview & Resized Upload */}
      <div className={`p-4 border flex flex-col sm:flex-row sm:items-center gap-4 ${innerBoxClass}`}>
        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-amber-500/60 bg-slate-800 flex-shrink-0 flex items-center justify-center">
          {isRenderableImageUrl(activePhotoSrc) ? (
            <img
              src={activePhotoSrc}
              alt={`${form.name || profile.name} preview`}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-7 h-7 text-slate-500" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <label
            htmlFor="member-photo-input"
            className={`block text-xs font-bold uppercase tracking-wider ${mutedText}`}
          >
            Profile Photo (JPEG, PNG, or WebP · resized to 800px max · 500 KB max)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="member-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-600 file:text-white hover:file:bg-amber-500"
            />
            {pendingPhoto && (
              <button
                type="button"
                onClick={handlePhotoUpload}
                disabled={uploadingPhoto}
                className="px-3 py-1.5 text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
              </button>
            )}
          </div>
          {pendingPhoto && (
            <p className={`text-[11px] ${mutedText}`}>
              Preview ready: {pendingPhoto.width}×{pendingPhoto.height}px ·{' '}
              {Math.max(1, Math.round(pendingPhoto.size / 1024))} KB
            </p>
          )}
        </div>
      </div>

      {/* Core Public Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="edit-profile-name"
            className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
          >
            Public Name
          </label>
          <input
            id="edit-profile-name"
            type="text"
            required
            maxLength={80}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div>
          <label
            htmlFor="edit-profile-location"
            className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
          >
            Location
          </label>
          <input
            id="edit-profile-location"
            type="text"
            required
            maxLength={120}
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          />
        </div>

        <div>
          <label
            htmlFor="edit-profile-team-section"
            className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
          >
            Team Section
          </label>
          <select
            id="edit-profile-team-section"
            value={form.teamSection}
            onChange={(e) => setForm({ ...form, teamSection: e.target.value })}
            className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
          >
            {TEAM_SECTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className={`text-[10px] mt-1 ${mutedText}`}>
            Choose which tab your profile appears under in the Team section.
          </p>
        </div>

        {isSuperAdmin && form.teamSection === 'Lead' && (
          <div>
            <label
              htmlFor="edit-profile-lead-role"
              className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
            >
              Lead Role
            </label>
            <select
              id="edit-profile-lead-role"
              value={form.leadRole}
              onChange={(e) => setForm({ ...form, leadRole: e.target.value })}
              className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
            >
              <option value="">Select Lead role...</option>
              {LEAD_ROLE_OPTIONS.map((roleLabel) => (
                <option key={roleLabel} value={roleLabel}>
                  {roleLabel}
                </option>
              ))}
            </select>
            <p className={`text-[10px] mt-1 ${mutedText}`}>
              Superadmin only · displayed as your Lead title on the Team page.
            </p>
          </div>
        )}
      </div>

      <div>
        <label
          htmlFor="edit-profile-bio"
          className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
        >
          Bio
        </label>
        <textarea
          id="edit-profile-bio"
          required
          rows={3}
          maxLength={2000}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
        />
      </div>

      {/* Social Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          ['github', 'GitHub URL', 'https://github.com/username'],
          ['linkedin', 'LinkedIn URL', 'https://www.linkedin.com/in/username'],
          ['twitter', 'Twitter / X URL', 'https://x.com/username'],
        ].map(([key, label, placeholder]) => (
          <div key={key}>
            <label
              htmlFor={`edit-social-${key}`}
              className={`block text-[11px] uppercase tracking-wider mb-1 ${mutedText}`}
            >
              {label}
            </label>
            <input
              id={`edit-social-${key}`}
              type="text"
              maxLength={300}
              placeholder={placeholder}
              value={form.social[key]}
              onChange={(e) =>
                setForm({
                  ...form,
                  social: { ...form.social, [key]: e.target.value },
                })
              }
              className={`w-full px-3 py-2 text-xs border focus:outline-none ${inputClass}`}
            />
          </div>
        ))}
      </div>

      {/* Skills Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={`text-xs uppercase tracking-wider font-bold ${mutedText}`}>
            Skills (0–100)
          </span>
          <button
            type="button"
            onClick={addSkillRow}
            className="px-2.5 py-1 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Skill
          </button>
        </div>

        <div className="space-y-2">
          {form.skills.map((skill, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                maxLength={50}
                aria-label={`Skill name ${idx + 1}`}
                placeholder="Skill name (e.g. React)"
                value={skill.name}
                onChange={(e) => updateSkillRow(idx, 'name', e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
              />
              <input
                type="number"
                required
                min={0}
                max={100}
                aria-label={`Skill level ${idx + 1}`}
                value={skill.level}
                onChange={(e) => updateSkillRow(idx, 'level', e.target.value)}
                className={`w-24 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
              />
              <button
                type="button"
                onClick={() => removeSkillRow(idx)}
                aria-label={`Remove skill ${idx + 1}`}
                className="px-2.5 py-1.5 text-[11px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Core Competencies Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs uppercase tracking-wider font-bold ${mutedText}`}>
            Core Competencies ({form.coreCompetencies.length}/{MAX_CORE_COMPETENCIES})
          </span>
          {form.coreCompetencies.length > 0 && (
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, coreCompetencies: [] }))}
              className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-500/40 text-slate-400 rounded-lg hover:bg-slate-500/10"
            >
              Clear All
            </button>
          )}
        </div>

        <div className={`p-4 border space-y-3 ${innerBoxClass}`}>
          {form.coreCompetencies.length === 0 ? (
            <p className={`text-xs ${mutedText}`}>
              No core competencies added yet. Add strengths like System Architecture, Agile, or Team Leadership.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {form.coreCompetencies.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border ${
                    theme === 'bot'
                      ? 'border-green-500 text-green-400 bg-black rounded-none font-mono'
                      : theme === 'light'
                        ? 'bg-amber-50 text-amber-800 border-amber-200 rounded-lg'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/25 rounded-lg'
                  }`}
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => removeCompetency(idx)}
                    aria-label={`Remove core competency ${item}`}
                    className="opacity-70 hover:opacity-100 hover:text-red-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={50}
              aria-label="Add core competency"
              placeholder="Add competency (e.g. Cloud DevOps, UI/UX, Public Speaking)"
              value={newCompetency}
              onChange={(e) => setNewCompetency(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCompetency();
                }
              }}
              className={`flex-1 px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
            />
            <button
              type="button"
              onClick={addCompetency}
              disabled={!newCompetency.trim() || form.coreCompetencies.length >= MAX_CORE_COMPETENCIES}
              className="px-3 py-1.5 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Competency
            </button>
          </div>
        </div>
      </div>

      {/* Personal Achievements Editor */}
      <AchievementListEditor
        achievements={form.personalAchievements}
        onChange={handleAchievementsChange}
        onUploadingChange={setUploadingAchPhoto}
        theme={theme}
        onSessionExpired={onSessionExpired}
        idPrefix="member-ach"
        heading="Personal Achievements & Photos"
        disabled={saving || uploadingPhoto}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || uploadingPhoto || uploadingAchPhoto}
          className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all disabled:opacity-50 ${
            theme === 'bot'
              ? 'bg-green-500 text-black rounded-none'
              : 'bg-amber-600 hover:bg-amber-500 text-white rounded-xl'
          }`}
        >
          <Save className="w-4 h-4" />
          {uploadingAchPhoto
            ? 'Uploading Photo...'
            : saving
              ? 'Saving Profile...'
              : 'Save Profile'}
        </button>
      </div>
    </form>
  );
}
