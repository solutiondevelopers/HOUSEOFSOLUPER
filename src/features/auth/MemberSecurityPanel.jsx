import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import { changeMyPassword } from '../../api/auth';
import { getPortalThemeClasses } from './portalStyles';

function validateClientPasswordStrength(password, username = '') {
  if (!password) {
    return 'New password is required.';
  }
  if (password.length < 12 || password.length > 128) {
    return 'Password must be between 12 and 128 characters.';
  }
  if (password.trim().length === 0) {
    return 'Password cannot be only whitespace.';
  }
  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;
  const minClasses = password.length >= 16 ? 2 : 3;
  if (classes < minClasses) {
    return minClasses === 2
      ? 'Long passphrases (16+ chars) must include at least 2 character classes.'
      : 'Password must include at least 3 of: lowercase, uppercase, digits, and symbols.';
  }
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (normalizedUsername.length >= 3 && password.toLowerCase().includes(normalizedUsername)) {
    return 'Password must not contain the username.';
  }
  return '';
}

const INITIAL_VISIBILITY = {
  current: false,
  next: false,
  confirm: false,
};

function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  autoComplete,
  placeholder,
  disabled,
  inputClass,
  mutedText,
  theme,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`block text-xs uppercase tracking-widest font-bold mb-2 ${mutedText}`}
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          disabled={disabled}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full px-4 py-3 pr-11 text-sm border focus:outline-none transition-colors disabled:opacity-50 ${inputClass}`}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          disabled={disabled}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className={`absolute inset-y-0 right-0 px-3 flex items-center justify-center transition-colors disabled:opacity-50 ${
            theme === 'bot'
              ? 'text-green-600 hover:text-green-400'
              : theme === 'light'
                ? 'text-slate-500 hover:text-amber-600'
                : 'text-slate-400 hover:text-amber-400'
          }`}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function MemberSecurityPanel({ theme = 'dark', username = '', onSessionExpired }) {
  const { cardClass, inputClass, mutedText, primaryBtnClass } = getPortalThemeClasses(theme);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [visibility, setVisibility] = useState(INITIAL_VISIBILITY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const toggleField = (field) => {
    setVisibility((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Current password is required.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    const strengthError = validateClientPasswordStrength(newPassword, username);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await changeMyPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setVisibility(INITIAL_VISIBILITY);
      setSuccess(
        result?.message ||
          'Password updated successfully. All other active sessions have been signed out.',
      );
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
      setError(err?.message || 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="account-security-heading"
      className={`p-6 border space-y-5 ${cardClass}`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Lock className={`w-4 h-4 ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'}`} />
          <h2 id="account-security-heading" className="text-base font-bold uppercase tracking-wider">
            Account Security
          </h2>
        </div>
        <p className={`text-xs ${mutedText}`}>
          Update your password. Use 12–128 characters with at least 3 character classes (or 16+ characters with 2 classes), and do not include your username. Other active sessions will be signed out automatically.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className={`p-3.5 border text-xs flex items-start gap-2 ${
            theme === 'bot'
              ? 'border-red-700 bg-red-950/40 text-red-400 font-mono rounded-none'
              : 'border-red-500/30 bg-red-500/10 text-red-400 rounded-xl'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className={`p-3.5 border text-xs flex items-start gap-2 ${
            theme === 'bot'
              ? 'border-green-500 bg-green-950/40 text-green-300 font-mono rounded-none'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 rounded-xl'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <PasswordField
            id="security-current-password"
            name="currentPassword"
            label="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            visible={visibility.current}
            onToggleVisibility={() => toggleField('current')}
            autoComplete="current-password"
            placeholder="Enter current password"
            disabled={submitting}
            inputClass={inputClass}
            mutedText={mutedText}
            theme={theme}
          />

          <PasswordField
            id="security-new-password"
            name="newPassword"
            label="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            visible={visibility.next}
            onToggleVisibility={() => toggleField('next')}
            autoComplete="new-password"
            placeholder="Enter new password"
            disabled={submitting}
            inputClass={inputClass}
            mutedText={mutedText}
            theme={theme}
          />

          <PasswordField
            id="security-confirm-password"
            name="confirmPassword"
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            visible={visibility.confirm}
            onToggleVisibility={() => toggleField('confirm')}
            autoComplete="new-password"
            placeholder="Confirm new password"
            disabled={submitting}
            inputClass={inputClass}
            mutedText={mutedText}
            theme={theme}
          />
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className={`w-full sm:w-auto px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${primaryBtnClass}`}
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
}
