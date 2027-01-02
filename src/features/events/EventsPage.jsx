import React, { useRef, useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  X,
  Mail,
  Calendar,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
} from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { uploadAchievementPhoto } from '../../api/team';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { RevealOnScroll } from '../../shared/components/RevealOnScroll';
import { Button } from '../../shared/components/Button';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { scrollToContact } from '../../shared/utils/navigation';
import { EVENTS_DATA } from './data/eventsData';

const EMPTY_EVENT_DRAFT = {
  title: '',
  date: '',
  time: '',
  location: '',
  desc: '',
  tag: 'Workshop',
  status: 'Registration Open',
  image: '',
};

export const EventsPage = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const events = cms?.siteContent?.events?.items || EVENTS_DATA;

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registeredIds, setRegisteredIds] = useState([]);
  const [busyKey, setBusyKey] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [eventDraft, setEventDraft] = useState(EMPTY_EVENT_DRAFT);

  const fileInputRefs = useRef({});
  const modalImageInputRef = useRef(null);

  const handleInterestToggle = (eventId) => {
    setRegisteredIds((prev) =>
      prev.includes(eventId) ? prev : [...prev, eventId],
    );
  };

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving event photos requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const uploadEventImage = async (file) => {
    const prepared = await prepareAchievementPhoto(file);
    try {
      const res = await uploadAchievementPhoto(prepared.blob, file.name || 'event-photo.jpg');
      const url = res?.media?.url;
      if (!url) throw new Error('Upload succeeded without returning an image URL.');
      return url;
    } finally {
      if (prepared.previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(prepared.previewUrl);
      }
    }
  };

  const handleChangeEventPhoto = async (evt, file) => {
    if (!file || !isAdmin) return;
    setBusyKey(`event-${evt.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const url = await uploadEventImage(file);
      const nextItems = events.map((item) =>
        item.id === evt.id ? { ...item, image: url } : item,
      );
      await saveAdminSiteSection('events', {
        data: { items: nextItems },
        summary: `Updated image for event "${evt.title}"`,
      });
      if (cms?.refreshSiteContent) {
        await cms.refreshSiteContent();
      }
      setStatusMsg(`Updated image for "${evt.title}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to update event photo.'));
    } finally {
      setBusyKey('');
    }
  };

  const handleModalImageSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyKey('modal-image');
    setErrorMsg('');
    try {
      const url = await uploadEventImage(file);
      setEventDraft((prev) => ({ ...prev, image: url }));
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to upload event image.'));
    } finally {
      setBusyKey('');
    }
  };

  const openAddModal = () => {
    setErrorMsg('');
    setEditingIndex(null);
    setEventDraft(EMPTY_EVENT_DRAFT);
    setShowAddModal(true);
  };

  const openEditModal = (evt, idx) => {
    setErrorMsg('');
    setEditingIndex(idx);
    setEventDraft({
      title: evt.title || '',
      date: evt.date || '',
      time: evt.time || '',
      location: evt.location || '',
      desc: evt.desc || '',
      tag: evt.tag || 'Event',
      status: evt.status || 'Coming Soon',
      image: evt.image || '',
    });
    setShowAddModal(true);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingIndex(null);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    if (!eventDraft.title.trim() || !eventDraft.image.trim()) {
      setErrorMsg('Please enter an event title and upload an image.');
      return;
    }
    setBusyKey('create-event');
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingIndex !== null) {
        const target = events[editingIndex];
        const updatedEvent = {
          id: target?.id ?? `evt-${Date.now()}`,
          title: eventDraft.title.trim(),
          date: eventDraft.date.trim() || 'TBA',
          time: eventDraft.time.trim() || 'TBA',
          location: eventDraft.location.trim() || 'TBA',
          desc: eventDraft.desc.trim() || eventDraft.title.trim(),
          tag: eventDraft.tag.trim() || 'Event',
          status: eventDraft.status.trim() || 'Coming Soon',
          image: eventDraft.image.trim(),
        };
        const nextItems = events.map((item, idx) =>
          idx === editingIndex ? updatedEvent : item,
        );
        await saveAdminSiteSection('events', {
          data: { items: nextItems },
          summary: `Updated event "${updatedEvent.title}"`,
        });
        if (cms?.refreshSiteContent) {
          await cms.refreshSiteContent();
        }
        setEventDraft(EMPTY_EVENT_DRAFT);
        closeModal();
        setStatusMsg(`Updated event "${updatedEvent.title}".`);
      } else {
        const newEvent = {
          id: `evt-${Date.now()}`,
          title: eventDraft.title.trim(),
          date: eventDraft.date.trim() || 'TBA',
          time: eventDraft.time.trim() || 'TBA',
          location: eventDraft.location.trim() || 'TBA',
          desc: eventDraft.desc.trim() || eventDraft.title.trim(),
          tag: eventDraft.tag.trim() || 'Event',
          status: eventDraft.status.trim() || 'Coming Soon',
          image: eventDraft.image.trim(),
        };
        await saveAdminSiteSection('events', {
          data: { items: [newEvent, ...events] },
          summary: `Added event "${newEvent.title}"`,
        });
        if (cms?.refreshSiteContent) {
          await cms.refreshSiteContent();
        }
        setEventDraft(EMPTY_EVENT_DRAFT);
        closeModal();
        setStatusMsg(`Added event "${newEvent.title}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingIndex !== null ? 'Failed to update event.' : 'Failed to add event.',
        ),
      );
    } finally {
      setBusyKey('');
    }
  };

  const modalBgClass =
    theme === 'bot'
      ? 'bg-black/95 border-green-700 text-green-400 font-mono rounded-none'
      : theme === 'light'
        ? 'bg-white border-slate-200 text-slate-900 rounded-3xl'
        : 'bg-slate-950/95 border-slate-800 text-white rounded-3xl';

  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="Events Protocol" subtitle="Upcoming sprints, workshops, and hackathons." />

        {isAdmin && (
          <div className="mt-6 space-y-3">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Add Event</span>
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {events.map((evt, idx) => {
            const isRegistered = registeredIds.includes(evt.id);
            return (
              <RevealOnScroll key={evt.id}>
                <div className={`group h-full flex flex-col overflow-hidden transition-all duration-300 backdrop-blur-md border ${theme === 'bot'
                  ? 'bg-black/80 border-green-900 hover:border-green-500 rounded-none hover:shadow-[0_0_20px_rgba(34,197,94,0.1)]'
                  : (theme === 'light' ? 'bg-white/80 rounded-2xl border-slate-200 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-500/10' : 'bg-slate-900/80 rounded-2xl border-slate-800 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-900/20')
                  }`}>
                  <div className="h-48 relative overflow-hidden bg-slate-800">
                    <img src={evt.image} alt={evt.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    {isAdmin && (
                      <>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[evt.id] = el;
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          aria-label={`Change image for ${evt.title}`}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            handleChangeEventPhoto(evt, file);
                          }}
                          className="sr-only"
                        />
                        <button
                          type="button"
                          disabled={busyKey === `event-${evt.id}`}
                          onClick={() => fileInputRefs.current[evt.id]?.click()}
                          className="absolute top-4 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white shadow-md disabled:opacity-50"
                        >
                          {busyKey === `event-${evt.id}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ImagePlus className="w-3 h-3" />
                          )}
                          <span>{busyKey === `event-${evt.id}` ? 'Saving...' : 'Change Photo'}</span>
                        </button>
                      </>
                    )}
                    <span className={`absolute top-4 right-4 text-xs font-mono px-2.5 py-1 border uppercase tracking-wider ${theme === 'bot' ? 'bg-black border-green-700 text-green-400 rounded-none' : 'bg-slate-900/90 border-slate-800 text-amber-400 rounded-full'
                      }`}>
                      {evt.tag}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <span className={`text-xs font-mono uppercase tracking-wider mb-2 ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>{evt.date} /// {evt.time}</span>
                    <h3 className={`text-xl font-bold mb-3 transition-colors ${theme === 'bot' ? 'text-green-400 font-mono group-hover:text-green-300' : (theme === 'light' ? 'text-slate-900 group-hover:text-amber-600' : 'text-white group-hover:text-amber-400')}`}>{evt.title}</h3>
                    <div className={`text-xs flex items-center gap-2 mb-4 ${theme === 'bot' ? 'text-green-800' : 'text-slate-500'}`}>
                      <MapPin className="w-4 h-4" /> {evt.location}
                    </div>
                    <p className={`mb-6 flex-1 text-sm ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>{evt.desc}</p>
                    <div className="flex items-center justify-between mt-auto gap-3">
                      <span className={`text-xs font-bold font-mono ${evt.status === 'Registration Open' ? 'text-emerald-500' : 'text-amber-500'}`}>● {evt.status}</span>
                      <Button
                        type="button"
                        theme={theme}
                        variant={isRegistered ? 'secondary' : 'primary'}
                        onClick={() => setSelectedEvent(evt)}
                      >
                        {isRegistered
                          ? (theme === 'bot' ? 'REGISTERED' : 'Registered ✓')
                          : (theme === 'bot' ? 'INIT_REGISTRATION' : 'Register Now')}
                      </Button>
                    </div>
                    {isAdmin && (
                      <div className="mt-3 pt-3 border-t border-slate-700/20">
                        <button
                          type="button"
                          onClick={() => openEditModal(evt, idx)}
                          aria-label={`Edit event ${evt.title}`}
                          className="w-full px-3 py-1.5 text-[11px] font-bold uppercase border border-amber-500/40 text-amber-500 rounded-lg hover:bg-amber-500/10 inline-flex items-center justify-center gap-1.5"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Event</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
      </div>

      {isAdmin && showAddModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveEvent}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-950 text-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingIndex !== null ? 'Edit Event' : 'Add Event'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close event dialog"
                className="p-1.5 rounded-full text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={140}
              placeholder="Event title"
              value={eventDraft.title}
              onChange={(e) => setEventDraft((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={80}
                placeholder="Date (e.g. August 15, 2026)"
                value={eventDraft.date}
                onChange={(e) => setEventDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={80}
                placeholder="Time"
                value={eventDraft.time}
                onChange={(e) => setEventDraft((prev) => ({ ...prev, time: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                maxLength={140}
                placeholder="Location"
                value={eventDraft.location}
                onChange={(e) => setEventDraft((prev) => ({ ...prev, location: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={40}
                placeholder="Tag (Workshop)"
                value={eventDraft.tag}
                onChange={(e) => setEventDraft((prev) => ({ ...prev, tag: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={60}
                placeholder="Status"
                value={eventDraft.status}
                onChange={(e) => setEventDraft((prev) => ({ ...prev, status: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <textarea
              rows={2}
              maxLength={1000}
              placeholder="Event description"
              value={eventDraft.desc}
              onChange={(e) => setEventDraft((prev) => ({ ...prev, desc: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
            />
            <div className="flex items-center gap-3">
              <input
                ref={modalImageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Upload new event image"
                onChange={handleModalImageSelect}
                className="sr-only"
              />
              <button
                type="button"
                disabled={busyKey === 'modal-image'}
                onClick={() => modalImageInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {busyKey === 'modal-image' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                <span>{eventDraft.image ? 'Change Image' : 'Choose Image'}</span>
              </button>
              {eventDraft.image && (
                <img
                  src={eventDraft.image}
                  alt="New event preview"
                  className="w-16 h-10 object-cover rounded-lg border border-slate-700"
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === 'create-event' || busyKey === 'modal-image'}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50"
              >
                {busyKey === 'create-event'
                  ? 'Saving...'
                  : editingIndex !== null
                    ? 'Update Event'
                    : 'Save Event'}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedEvent && (
        <div
          onClick={() => setSelectedEvent(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-[fade-in_0.2s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-lg w-full p-6 sm:p-8 border backdrop-blur-xl shadow-2xl ${modalBgClass}`}
          >
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close event registration"
              className="absolute top-5 right-5 text-slate-400 hover:text-amber-500 transition-colors p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <span className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>
              // EVENT_PROTOCOL // {selectedEvent.tag.toUpperCase()}
            </span>
            <h3 className="text-2xl font-black mt-1 mb-3">{selectedEvent.title}</h3>

            <div className={`space-y-1.5 text-xs mb-4 ${theme === 'bot' ? 'text-green-600' : 'text-slate-400'}`}>
              <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-amber-500" /> {selectedEvent.date} ({selectedEvent.time})</div>
              <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-amber-500" /> {selectedEvent.location}</div>
            </div>

            <p className={`text-sm leading-relaxed mb-6 ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
              {selectedEvent.desc}
            </p>

            {registeredIds.includes(selectedEvent.id) ? (
              <div className={`p-3.5 rounded-xl border mb-5 flex items-center gap-2 text-xs font-semibold ${theme === 'bot' ? 'border-green-600 bg-green-950/30 text-green-400 rounded-none' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'}`}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Interest recorded! For team slot confirmation, contact us below.</span>
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-3">
              {!registeredIds.includes(selectedEvent.id) && (
                <Button
                  type="button"
                  theme={theme}
                  variant="primary"
                  className="flex-1"
                  onClick={() => handleInterestToggle(selectedEvent.id)}
                >
                  {theme === 'bot' ? 'CONFIRM_SLOT' : 'Confirm Interest'}
                </Button>
              )}
              <Button
                type="button"
                theme={theme}
                variant="secondary"
                icon={Mail}
                className="flex-1"
                onClick={() => {
                  setSelectedEvent(null);
                  scrollToContact();
                }}
              >
                Contact Organizers
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
