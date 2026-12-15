import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';

const DOMAIN_TABS = [
  'All',
  'Full Stack',
  'Frontend',
  'Backend',
  'AI & Data',
  'Mobile',
  'DevOps',
  'Security',
  'Design',
  'Business & Strategy',
];

const DEFAULT_STARTERS = [
  'What is the best roadmap for my domain?',
  'Who are the mentors in Full Stack & AI & Data?',
  'Which club projects can I contribute to?',
];

const THEME_STYLES = {
  light: {
    launcher: 'bg-slate-900 text-amber-400 border border-slate-700 hover:bg-slate-800 shadow-xl',
    panel: 'bg-white border-slate-200 shadow-2xl rounded-2xl text-slate-800',
    header: 'bg-slate-50 border-slate-200 text-slate-900',
    subText: 'text-slate-500',
    chipIdle: 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200',
    chipActive: 'bg-amber-600 text-white border-amber-600',
    userBubble: 'bg-amber-600 text-white rounded-2xl rounded-br-sm',
    botBubble: 'bg-slate-100 text-slate-800 border border-slate-200 rounded-2xl rounded-bl-sm',
    mentorCard: 'bg-white border-slate-200 text-slate-700',
    inputBar: 'bg-slate-50 border-slate-200',
    inputText: 'text-slate-900 placeholder:text-slate-400',
    accentBtn: 'bg-amber-600 hover:bg-amber-500 text-white',
    pillBtn: 'bg-white border-slate-200 text-slate-700 hover:border-amber-500 hover:text-amber-700',
  },
  dark: {
    launcher: 'bg-slate-900 text-amber-400 border border-amber-500/40 hover:border-amber-400 shadow-xl shadow-amber-500/10',
    panel: 'bg-slate-900 border-slate-700 shadow-2xl rounded-2xl text-slate-100',
    header: 'bg-slate-800/80 border-slate-700/70 text-white',
    subText: 'text-slate-400',
    chipIdle: 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500',
    chipActive: 'bg-amber-600 text-white border-amber-500',
    userBubble: 'bg-amber-600 text-white rounded-2xl rounded-br-sm',
    botBubble: 'bg-slate-800/90 text-slate-200 border border-slate-700 rounded-2xl rounded-bl-sm',
    mentorCard: 'bg-slate-900/90 border-slate-700 text-slate-300',
    inputBar: 'bg-slate-950/60 border-slate-700/70',
    inputText: 'text-white placeholder:text-slate-500',
    accentBtn: 'bg-amber-600 hover:bg-amber-500 text-white',
    pillBtn: 'bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-500 hover:text-amber-400',
  },
  bot: {
    launcher: 'bg-black text-green-400 border border-green-500 hover:bg-green-950/40 font-mono rounded-none shadow-[0_0_15px_rgba(34,197,94,0.25)]',
    panel: 'bg-black border-green-500 shadow-[0_0_25px_rgba(34,197,94,0.2)] rounded-none font-mono text-green-400',
    header: 'bg-green-950/30 border-green-800 text-green-400',
    subText: 'text-green-600',
    chipIdle: 'bg-black text-green-600 border-green-900 hover:border-green-500 hover:text-green-400 rounded-none',
    chipActive: 'bg-green-500 text-black border-green-400 rounded-none font-bold',
    userBubble: 'bg-green-900/40 text-green-300 border border-green-600 rounded-none',
    botBubble: 'bg-black text-green-400 border border-green-800 rounded-none',
    mentorCard: 'bg-green-950/20 border-green-800 text-green-400 rounded-none',
    inputBar: 'bg-black border-green-800',
    inputText: 'text-green-400 placeholder:text-green-800',
    accentBtn: 'bg-green-500 hover:bg-green-400 text-black rounded-none',
    pillBtn: 'bg-black border-green-800 text-green-500 hover:border-green-400 rounded-none',
  },
};

/**
 * Render simple inline formatting (**bold** and `code`) safely as React nodes.
 */
function renderFormattedLine(line, keyPrefix) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="px-1 py-0.5 mx-0.5 text-[11px] rounded bg-black/20 border border-current/15 font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ text }) {
  const lines = (text || '').split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={`sp-${i}`} className="h-1" />;
        return (
          <p key={`ln-${i}`} className="break-words">
            {renderFormattedLine(line, `ln-${i}`)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Floating Domain Mentorship Chatbot for Solution Developers club members.
 */
const DEFAULT_WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'mentor',
  domain: 'All',
  text: 'Welcome to **Solupers Domain Mentorship**! Pick your domain above and ask any technical, project, or roadmap doubt.',
  followUps: DEFAULT_STARTERS,
};

export default function MentorshipChatbot({ theme = 'light', authUser = null }) {
  const styles = THEME_STYLES[theme] || THEME_STYLES.light;
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [domainsData, setDomainsData] = useState([]);
  const [apiStatus, setApiStatus] = useState('connecting');
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([DEFAULT_WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [escalatingId, setEscalatingId] = useState(null);
  const [ticketsByMessage, setTicketsByMessage] = useState({});
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      try {
        const domainsRes = await fetch('/api/mentorship/domains', {
          credentials: 'include',
        });

        if (!active) return;

        if (domainsRes.ok) {
          const payload = await domainsRes.json();
          setDomainsData(payload.domains || []);
          setApiStatus(payload.llmEnabled ? 'ai-live' : 'api-live');
        } else {
          setApiStatus('offline');
        }

        if (authUser) {
          const sessionRes = await fetch('/api/mentorship/session', {
            credentials: 'include',
          });
          if (active && sessionRes.ok) {
            const sessionPayload = await sessionRes.json();
            setSessionId(sessionPayload.sessionId || null);
            if (Array.isArray(sessionPayload.messages) && sessionPayload.messages.length > 0) {
              setMessages(sessionPayload.messages);
              if (sessionPayload.domain) {
                setSelectedDomain(sessionPayload.domain);
              }
            } else {
              setMessages([DEFAULT_WELCOME_MESSAGE]);
            }
          }
        } else {
          setSessionId(null);
          setTicketsByMessage({});
          setMessages([DEFAULT_WELCOME_MESSAGE]);
        }
      } catch {
        if (active) setApiStatus('offline');
      }
    }
    loadInitialData();
    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isSending]);

  const activeDomainProfile = domainsData.find((d) => d.id === selectedDomain);
  const quickStarters = activeDomainProfile?.starterQuestions || DEFAULT_STARTERS;

  const sendDoubt = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;
    if (!authUser) {
      setIsOpen(false);
      navigate('/login');
      return;
    }

    const optimisticUserMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      domain: selectedDomain,
      text,
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    if (rawText === undefined) setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/mentorship/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(sessionId ? { sessionId } : {}),
          domain: selectedDomain,
          message: text,
        }),
      });

      if (response.status === 401) {
        setMessages((prev) => [
          ...prev,
          {
            id: `auth_${Date.now()}`,
            role: 'mentor',
            domain: selectedDomain,
            text: 'Please sign in through the **Soluper Portal** (`/login`) to start a mentorship chat session.',
            followUps: [],
          },
        ]);
        return;
      }

      if (!response.ok) {
        throw new Error('Mentorship API returned an error.');
      }

      const data = await response.json();
      if (data?.sessionId) {
        setSessionId(data.sessionId);
      }
      setApiStatus(data?.reply?.mode?.includes('llm') ? 'ai-live' : 'api-live');
      setMessages((prev) => [...prev, data.reply]);
    } catch {
      setApiStatus('offline');
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'mentor',
          domain: selectedDomain,
          text: 'Mentorship backend is unreachable right now. Start it with `npm run dev` or `npm run server` and try again.',
          followUps: quickStarters.slice(0, 2),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleEscalate = async (msg) => {
    if (escalatingId || ticketsByMessage[msg.id]) return;
    setEscalatingId(msg.id);

    const userIndex = messages.findIndex((m) => m.id === msg.id);
    const prevUserMsg = [...messages].slice(0, userIndex).reverse().find((m) => m.role === 'user');
    const doubtText = prevUserMsg?.text || msg.text;

    try {
      const res = await fetch('/api/mentorship/escalate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(sessionId ? { sessionId } : {}),
          domain: msg.domain && msg.domain !== 'All' ? msg.domain : 'Full Stack',
          doubt: doubtText,
        }),
      });
      if (res.ok) {
        const { ticket } = await res.json();
        setTicketsByMessage((prev) => ({ ...prev, [msg.id]: ticket }));
      }
    } finally {
      setEscalatingId(null);
    }
  };

  const handleClearHistory = async () => {
    if (authUser) {
      try {
        await fetch('/api/mentorship/session', {
          method: 'DELETE',
          credentials: 'include',
        });
      } catch {
        // Ignore network errors when resetting local UI state
      }
    }
    setSessionId(null);
    setTicketsByMessage({});
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'mentor',
        domain: selectedDomain,
        text: `Session cleared. Ready to mentor you in **${selectedDomain === 'All' ? 'any club domain' : selectedDomain}**!`,
        followUps: quickStarters,
      },
    ]);
  };

  const panelDimensions = isExpanded
    ? 'w-[calc(100vw-2rem)] sm:w-[460px] h-[75vh] max-h-[640px]'
    : 'w-[calc(100vw-2rem)] sm:w-[370px] h-[510px] max-h-[75vh]';

  return (
    <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start">
      {isOpen && (
        <div className={`mb-3 border flex flex-col overflow-hidden transition-all duration-200 ${panelDimensions} ${styles.panel}`}>
          {/* Header */}
          <div className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${styles.header}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`p-1.5 rounded-lg ${theme === 'bot' ? 'bg-green-500 text-black rounded-none' : 'bg-amber-600 text-white'}`}>
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm truncate">Domain Mentor AI</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                    apiStatus === 'offline'
                      ? 'border-red-500/40 text-red-400'
                      : theme === 'bot'
                        ? 'border-green-500 text-green-400 rounded-none'
                        : 'border-emerald-500/40 text-emerald-500'
                  }`}>
                    {apiStatus === 'ai-live' ? 'LLM Live' : apiStatus === 'api-live' ? 'API Live' : 'Offline'}
                  </span>
                </div>
                <p className={`text-[11px] truncate ${styles.subText}`}>
                  {authUser ? `Signed in as ${authUser.displayName}` : 'Sign in required for chat'} • {selectedDomain}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear mentorship chat"
                className={`p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity ${styles.subText}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={isExpanded ? 'Compact view' : 'Expand view'}
                className={`hidden sm:inline-flex p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity ${styles.subText}`}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Mentorship Chatbot"
                className={`p-1.5 rounded-lg opacity-75 hover:opacity-100 transition-opacity ${styles.subText}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Domain Filter Bar */}
          <div className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar ${styles.inputBar}`}>
            {DOMAIN_TABS.map((domain) => {
              const active = selectedDomain === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`px-2.5 py-1 text-[11px] font-medium border rounded-full whitespace-nowrap transition-colors ${
                    active ? styles.chipActive : styles.chipIdle
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>

          {/* Messages */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 text-xs sm:text-[13px]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const ticket = ticketsByMessage[msg.id];
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[88%] px-3.5 py-2.5 ${isUser ? styles.userBubble : styles.botBubble}`}>
                    {!isUser && msg.domain && msg.domain !== 'All' && (
                      <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1 opacity-75 flex items-center gap-1`}>
                        <Sparkles className="w-3 h-3" /> {msg.domain} Mentor
                      </div>
                    )}

                    <FormattedMessage text={msg.text} />

                    {!isUser && Array.isArray(msg.mentors) && msg.mentors.length > 0 && (
                      <div className={`mt-2.5 pt-2 border-t border-current/15 space-y-1.5`}>
                        <div className="text-[10px] uppercase tracking-wider font-semibold opacity-75 flex items-center gap-1">
                          <UserCheck className="w-3 h-3" /> Club Domain Leads
                        </div>
                        {msg.mentors.map((mentor) => (
                          <div
                            key={mentor.name}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${styles.mentorCard}`}
                          >
                            <div className="min-w-0">
                              <div className="font-semibold truncate">{mentor.name}</div>
                              <div className="opacity-75 truncate text-[10px]">
                                {mentor.role} • {mentor.skills.slice(0, 3).join(', ')}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isUser &&
                      msg.id !== 'welcome' &&
                      !msg.id.startsWith('welcome_') &&
                      !msg.id.startsWith('auth_') &&
                      !msg.id.startsWith('err_') && (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {ticket ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Ticket {ticket.ticketId} queued for {ticket.assignedLead}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEscalate(msg)}
                            disabled={escalatingId === msg.id}
                            className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${styles.pillBtn}`}
                          >
                            {escalatingId === msg.id ? 'Queuing...' : 'Escalate Doubt to Lead'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!isUser && Array.isArray(msg.followUps) && msg.followUps.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                      {msg.followUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendDoubt(q)}
                          className={`text-[11px] px-2.5 py-1 rounded-full border text-left transition-colors ${styles.pillBtn}`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className={`px-3.5 py-2.5 flex items-center gap-2 text-xs ${styles.botBubble}`}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Thinking through your {selectedDomain === 'All' ? 'domain' : selectedDomain} doubt...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Starter prompts strip when domain changes or input empty */}
          {messages.length <= 2 && (
            <div className={`px-3 py-1.5 border-t flex gap-1.5 overflow-x-auto no-scrollbar ${styles.inputBar}`}>
              {quickStarters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => sendDoubt(starter)}
                  className={`text-[10px] px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors ${styles.pillBtn}`}
                >
                  {starter}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          {authUser ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendDoubt();
              }}
              className={`p-2.5 border-t flex items-center gap-2 ${styles.inputBar}`}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask a ${selectedDomain === 'All' ? 'domain' : selectedDomain} doubt...`}
                className={`flex-1 bg-transparent border-none outline-none text-xs sm:text-sm px-1.5 ${styles.inputText}`}
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                aria-label="Send mentorship question"
                className={`p-2 rounded-xl transition-all disabled:opacity-40 ${styles.accentBtn}`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className={`p-3 border-t flex items-center justify-between gap-2 ${styles.inputBar}`}>
              <span className={`text-[11px] flex items-center gap-1.5 ${styles.subText}`}>
                <Lock className="w-3.5 h-3.5" /> Sign in to chat &amp; escalate doubts
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate('/login');
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${styles.accentBtn}`}
              >
                Sign In
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating Launcher Button (bottom-left, separate from DevBot on bottom-right) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle Domain Mentorship Chatbot"
        className={`flex items-center gap-2 px-4 py-3.5 rounded-full transition-transform hover:scale-105 ${styles.launcher}`}
      >
        {isOpen ? <X className="w-5 h-5" /> : <GraduationCap className="w-5 h-5" />}
        <span className="text-xs font-bold tracking-wide">
          {isOpen ? 'Close Mentor' : 'Domain Mentor'}
        </span>
      </button>
    </div>
  );
}
