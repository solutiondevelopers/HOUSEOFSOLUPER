import crypto from 'node:crypto';
import process from 'node:process';
import { prisma as defaultPrisma } from './db/prisma.js';
import {
  CLUB_MENTORS,
  CLUB_PROJECTS,
  DOMAIN_PROFILES,
  DOMAIN_TOPICS,
} from './mentorshipData.js';

export class MentorshipError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const STATUS_TO_LABEL = {
  QUEUED: 'Queued for Mentor Review',
  IN_REVIEW: 'In Review',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

const LABEL_TO_STATUS = {
  'Queued for Mentor Review': 'QUEUED',
  QUEUED: 'QUEUED',
  'In Review': 'IN_REVIEW',
  IN_REVIEW: 'IN_REVIEW',
  Resolved: 'RESOLVED',
  RESOLVED: 'RESOLVED',
  Dismissed: 'DISMISSED',
  DISMISSED: 'DISMISSED',
};

function serializeTicket(ticket) {
  return {
    ticketId: ticket.ticketCode,
    sessionId: ticket.sessionId || null,
    domain: ticket.domain,
    assignedLead: ticket.assignedLead,
    assignedRole: ticket.assignedRole,
    doubt: ticket.doubt,
    status: STATUS_TO_LABEL[ticket.status] || ticket.status,
    moderatorNote: ticket.moderatorNote || '',
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    ...(ticket.member
      ? {
          memberUsername: ticket.member.username,
          memberName: ticket.member.displayName,
        }
      : {}),
    ...(ticket.moderatedBy
      ? {
          moderatedBy: ticket.moderatedBy.username,
        }
      : {}),
  };
}

function inferDomain(message, selectedDomain) {
  if (selectedDomain && selectedDomain !== 'All' && DOMAIN_PROFILES[selectedDomain]) {
    return selectedDomain;
  }

  const lower = message.toLowerCase();
  let bestDomain = 'Full Stack';
  let bestScore = 0;

  for (const topic of DOMAIN_TOPICS) {
    let score = 0;
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 2 : 1;
      }
    }
    if (lower.includes(topic.domain.toLowerCase())) {
      score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = topic.domain;
    }
  }

  return bestScore > 0 ? bestDomain : 'Full Stack';
}

function getMentorsForDomain(domain) {
  const exact = CLUB_MENTORS.filter((m) => m.domain === domain);
  if (exact.length > 0) return exact;
  return CLUB_MENTORS.slice(0, 2);
}

function findMatchingTopic(message, domain) {
  const lower = message.toLowerCase();
  let bestTopic = null;
  let bestScore = 0;

  for (const topic of DOMAIN_TOPICS) {
    let score = topic.domain === domain ? 1 : 0;
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  if (bestScore >= 2) return bestTopic;
  return DOMAIN_TOPICS.find((t) => t.domain === domain) || DOMAIN_TOPICS[0];
}

async function tryGenerateWithLLM({ message, domain, history, mentors }) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!geminiKey && !openAiKey) return null;

  const domainInfo = DOMAIN_PROFILES[domain] || DOMAIN_PROFILES['Full Stack'];
  const mentorList = mentors.map((m) => `${m.name} (${m.role}, ${m.skills.join('/')})`).join('; ');
  const systemPrompt = [
    'You are the Solution Developers (Solupers) Club Mentorship AI.',
    `Active Domain: ${domain} (${domainInfo.tagline}).`,
    `Relevant Club Mentors: ${mentorList}.`,
    'Mentor the club member clearly, concisely, and practically on their domain doubt.',
    'Include concrete steps, best practices, and when helpful suggest which club mentor they can connect with.',
  ].join(' ');

  try {
    if (geminiKey) {
      const recentContext = (history || [])
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'Member' : 'Mentor'}: ${m.text}`)
        .join('\n');

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${systemPrompt}\n\nRecent conversation:\n${recentContext}\n\nMember question: ${message}`,
                  },
                ],
              },
            ],
          }),
        },
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text.trim();
      }
    }

    if (openAiKey) {
      const messages = [
        { role: 'system', content: systemPrompt },
        ...(history || []).slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: message },
      ];

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages,
          temperature: 0.4,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return text.trim();
      }
    }
  } catch {
    return null;
  }

  return null;
}

function buildLocalMentorReply({ message, domain, mentors }) {
  const lower = message.toLowerCase().trim();
  const profile = DOMAIN_PROFILES[domain] || DOMAIN_PROFILES['Full Stack'];
  const primaryMentor = mentors[0];

  if (/^(hi|hello|hey|yo|namaste|help)\b/.test(lower) && lower.length < 35) {
    return {
      text: [
        `Welcome to **${domain} Mentorship**! Here is how I can help you right now:`,
        `- **Unblock technical doubts** across ${profile.stack.slice(0, 4).join(', ')}`,
        `- **Share a learning roadmap** tailored to Solution Developers club projects`,
        `- **Match you with a club lead** (e.g., ${primaryMentor.name}, ${primaryMentor.role}) for deeper 1:1 reviews`,
        '\nAsk your specific question or pick one of the prompts below!',
      ].join('\n'),
      followUps: profile.starterQuestions.slice(0, 2),
      mode: 'domain-engine',
    };
  }

  if (/\b(roadmap|learn|beginner|start|path|skill|grow)\b/.test(lower)) {
    return {
      text: [
        `**${domain} Mentorship Roadmap** (${profile.tagline}):`,
        ...profile.roadmap,
        `\n**Pro Tip:** Apply each milestone on a club build or reach out to **${primaryMentor.name}** (${primaryMentor.role}) for feedback.`,
      ].join('\n'),
      followUps: [
        `Which club project uses ${domain} skills?`,
        profile.starterQuestions[0],
      ],
      mode: 'domain-engine',
    };
  }

  if (/\b(mentor|lead|who|contact|reach|review|1:1)\b/.test(lower)) {
    const mentorLines = mentors.map(
      (m) => `- **${m.name}** — ${m.role} (${m.location}) | Skills: ${m.skills.join(', ')}`,
    );
    return {
      text: [
        `Here are your **${domain} Mentors** in Solution Developers:`,
        ...mentorLines,
        '\nYou can also click **"Escalate to Lead"** below any answer to log your doubt directly for review.',
      ].join('\n'),
      followUps: profile.starterQuestions.slice(0, 2),
      mode: 'domain-engine',
    };
  }

  if (/\b(project|edu-advisory|digi-traffic|devforge|contribute|repo)\b/.test(lower)) {
    const projectLines = CLUB_PROJECTS.map(
      (p) => `- **${p.title}** [${p.tags.join(', ')}]: ${p.desc}`,
    );
    return {
      text: [
        `Here are active **Solution Developers Projects** where you can practice **${domain}**:`,
        ...projectLines,
        `\nPick one aligned with ${profile.stack.slice(0, 3).join(', ')}, inspect its open issues, and start with a small scoped PR.`,
      ].join('\n'),
      followUps: [
        `Give me the ${domain} learning roadmap`,
        profile.starterQuestions[1] || profile.starterQuestions[0],
      ],
      mode: 'domain-engine',
    };
  }

  if (/\b(error|bug|crash|fail|broken|not working|debug|issue|exception|fix)\b/.test(lower)) {
    const topic = findMatchingTopic(message, domain);
    return {
      text: [
        `Let's debug your **${domain}** issue systematically:`,
        '1. **Isolate the boundary**: Check whether the failure is in input validation, state/render, network/API payload, or runtime environment.',
        '2. **Reproduce minimally**: Log the exact error message, HTTP status/stack trace, and minimal reproduction steps.',
        `3. **Domain Guidance (${topic.title})**:\n${topic.answer.slice(1).join('\n')}`,
        '\nShare the exact error message or snippet here and I will help narrow it down!',
      ].join('\n'),
      followUps: topic.followUps,
      mode: 'domain-engine',
    };
  }

  const matchedTopic = findMatchingTopic(message, domain);
  return {
    text: [
      `**${matchedTopic.title}** (${domain} Mentorship):`,
      ...matchedTopic.answer,
      `\n*Need a deeper code/architecture review? Connect with **${primaryMentor.name}** (${primaryMentor.role}).*`,
    ].join('\n'),
    followUps: matchedTopic.followUps,
    mode: 'domain-engine',
  };
}

/**
 * Return public domain metadata, starter questions, and mentor roster.
 */
export function getDomainsOverview() {
  const domains = Object.values(DOMAIN_PROFILES).map((profile) => ({
    ...profile,
    mentors: getMentorsForDomain(profile.id),
  }));

  return {
    domains,
    projects: CLUB_PROJECTS,
    llmEnabled: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
  };
}

/**
 * Fetch the authenticated member's active mentorship session from PostgreSQL.
 */
export async function getUserActiveSession(userId, { prisma = defaultPrisma } = {}) {
  const session = await prisma.mentorshipSession.findFirst({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      domain: true,
      messages: true,
      updatedAt: true,
    },
  });

  if (!session) {
    return { sessionId: null, domain: 'All', messages: [], updatedAt: null };
  }

  return {
    sessionId: session.id,
    domain: session.domain,
    messages: Array.isArray(session.messages) ? session.messages : [],
    updatedAt: session.updatedAt,
  };
}

/**
 * Fetch a specific mentorship session only if owned by `ownerUserId`.
 */
export async function getSessionHistory(sessionId, ownerUserId, { prisma = defaultPrisma } = {}) {
  const existing = await prisma.mentorshipSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      domain: true,
      messages: true,
      updatedAt: true,
    },
  });

  if (!existing) {
    return { sessionId, domain: 'All', messages: [], updatedAt: null };
  }

  if (existing.userId !== ownerUserId) {
    throw new MentorshipError(403, 'You do not have access to this mentorship session.');
  }

  return {
    sessionId: existing.id,
    domain: existing.domain,
    messages: Array.isArray(existing.messages) ? existing.messages : [],
    updatedAt: existing.updatedAt,
  };
}

/**
 * Clear all mentorship sessions for the authenticated user.
 */
export async function clearUserSessions(ownerUserId, { prisma = defaultPrisma } = {}) {
  await prisma.mentorshipSession.deleteMany({
    where: { userId: ownerUserId },
  });
  return { cleared: true };
}

/**
 * Clear a specific mentorship session only if owned by `ownerUserId`.
 */
export async function clearSessionHistory(sessionId, ownerUserId, { prisma = defaultPrisma } = {}) {
  const existing = await prisma.mentorshipSession.findUnique({
    where: { id: sessionId },
    select: { id: true, userId: true },
  });

  if (existing && existing.userId !== ownerUserId) {
    throw new MentorshipError(403, 'You do not have access to this mentorship session.');
  }

  if (existing) {
    await prisma.mentorshipSession.delete({
      where: { id: existing.id },
    });
  }

  return { cleared: true, sessionId };
}

/**
 * Process a mentorship chat message for an authenticated user and persist to PostgreSQL.
 */
export async function handleMentorshipChat({
  prisma = defaultPrisma,
  sessionId,
  ownerUserId,
  domain = 'All',
  message,
}) {
  if (!ownerUserId) {
    throw new MentorshipError(401, 'Authentication required.');
  }

  const cleanMessage = (message || '').trim();
  if (!cleanMessage) {
    throw new MentorshipError(400, 'Message cannot be empty.');
  }

  let existing = null;
  if (sessionId) {
    existing = await prisma.mentorshipSession.findUnique({
      where: { id: sessionId },
      select: { id: true, userId: true, domain: true, messages: true },
    });
    if (existing && existing.userId !== ownerUserId) {
      throw new MentorshipError(403, 'You do not have access to this mentorship session.');
    }
  } else {
    existing = await prisma.mentorshipSession.findFirst({
      where: { userId: ownerUserId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, userId: true, domain: true, messages: true },
    });
  }

  const priorMessages = Array.isArray(existing?.messages) ? existing.messages : [];
  const resolvedDomain = inferDomain(cleanMessage, domain);
  const mentors = getMentorsForDomain(resolvedDomain);

  const llmText = await tryGenerateWithLLM({
    message: cleanMessage,
    domain: resolvedDomain,
    history: priorMessages,
    mentors,
  });

  const profile = DOMAIN_PROFILES[resolvedDomain] || DOMAIN_PROFILES['Full Stack'];
  const reply = llmText
    ? {
        text: llmText,
        followUps: profile.starterQuestions.slice(0, 2),
        mode: process.env.GEMINI_API_KEY ? 'gemini-llm' : 'openai-llm',
      }
    : buildLocalMentorReply({ message: cleanMessage, domain: resolvedDomain, mentors });

  const now = new Date().toISOString();
  const userEntry = {
    id: crypto.randomUUID(),
    role: 'user',
    text: cleanMessage,
    domain: resolvedDomain,
    timestamp: now,
  };
  const mentorEntry = {
    id: crypto.randomUUID(),
    role: 'mentor',
    text: reply.text,
    domain: resolvedDomain,
    mentors: mentors.slice(0, 2),
    followUps: reply.followUps,
    mode: reply.mode,
    timestamp: now,
  };

  const nextMessages = [...priorMessages, userEntry, mentorEntry].slice(-50);

  let savedSession;
  if (existing) {
    savedSession = await prisma.mentorshipSession.update({
      where: { id: existing.id },
      data: {
        domain,
        messages: nextMessages,
      },
      select: { id: true },
    });
  } else {
    savedSession = await prisma.mentorshipSession.create({
      data: {
        userId: ownerUserId,
        domain,
        messages: nextMessages,
      },
      select: { id: true },
    });
  }

  return {
    sessionId: savedSession.id,
    resolvedDomain,
    reply: mentorEntry,
  };
}

/**
 * Escalate an unresolved doubt to PostgreSQL as an auditable EscalationTicket.
 */
export async function escalateDoubt({
  prisma = defaultPrisma,
  sessionId,
  ownerUserId,
  domain = 'Full Stack',
  doubt,
}) {
  if (!ownerUserId) {
    throw new MentorshipError(401, 'Authentication required.');
  }

  const cleanDoubt = (doubt || '').trim();
  if (!cleanDoubt) {
    throw new MentorshipError(400, 'Doubt description cannot be empty.');
  }

  const resolvedDomain = DOMAIN_PROFILES[domain] ? domain : 'Full Stack';
  const mentors = getMentorsForDomain(resolvedDomain);
  const assignedLead = mentors[0];
  const ticketCode = `SOL-${crypto.randomInt(100000, 999999)}`;

  const created = await prisma.$transaction(async (tx) => {
    const ticket = await tx.escalationTicket.create({
      data: {
        ticketCode,
        memberUserId: ownerUserId,
        sessionId: sessionId || null,
        domain: resolvedDomain,
        assignedLead: assignedLead.name,
        assignedRole: assignedLead.role,
        doubt: cleanDoubt,
        status: 'QUEUED',
      },
      include: {
        member: { select: { username: true, displayName: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId: ownerUserId,
        action: 'ESCALATION_TICKET_CREATED',
        targetUserId: ownerUserId,
        metadata: {
          ticketCode: ticket.ticketCode,
          domain: ticket.domain,
        },
      },
    });

    return ticket;
  });

  return serializeTicket(created);
}

/**
 * List escalation tickets submitted by the authenticated member only.
 */
export async function listMemberEscalations(memberUserId, { prisma = defaultPrisma } = {}) {
  const tickets = await prisma.escalationTicket.findMany({
    where: { memberUserId },
    orderBy: { createdAt: 'desc' },
    select: {
      ticketCode: true,
      sessionId: true,
      domain: true,
      assignedLead: true,
      assignedRole: true,
      doubt: true,
      status: true,
      moderatorNote: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return tickets.map(serializeTicket);
}

/**
 * List all escalation tickets for ADMIN review (without exposing sensitive internals).
 */
export async function listAdminEscalations({ prisma = defaultPrisma } = {}) {
  const tickets = await prisma.escalationTicket.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      member: { select: { username: true, displayName: true } },
      moderatedBy: { select: { username: true, displayName: true } },
    },
  });

  return tickets.map(serializeTicket);
}

/**
 * Moderate an escalation ticket status/note in PostgreSQL with audit logging.
 */
export async function updateEscalationStatus({
  prisma = defaultPrisma,
  ticketId,
  status,
  moderatorNote,
  actorUserId,
}) {
  const mappedStatus = LABEL_TO_STATUS[status];
  if (!mappedStatus) {
    throw new MentorshipError(400, 'Invalid escalation status.');
  }

  const updatedTicket = await prisma.$transaction(async (tx) => {
    const existing = await tx.escalationTicket.findUnique({
      where: { ticketCode: ticketId },
      select: {
        id: true,
        ticketCode: true,
        memberUserId: true,
        status: true,
        moderatorNote: true,
      },
    });

    if (!existing) {
      throw new MentorshipError(404, 'Escalation ticket not found.');
    }

    const cleanNote =
      typeof moderatorNote === 'string'
        ? moderatorNote.trim().slice(0, 500)
        : existing.moderatorNote;

    const updated = await tx.escalationTicket.update({
      where: { id: existing.id },
      data: {
        status: mappedStatus,
        moderatorNote: cleanNote ?? null,
        moderatedByUserId: actorUserId,
      },
      include: {
        member: { select: { username: true, displayName: true } },
        moderatedBy: { select: { username: true, displayName: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        actorUserId,
        action: 'ESCALATION_TICKET_MODERATED',
        targetUserId: existing.memberUserId,
        metadata: {
          ticketCode: existing.ticketCode,
          previousStatus: existing.status,
          newStatus: mappedStatus,
          hasModeratorNote: Boolean(cleanNote),
        },
      },
    });

    return updated;
  });

  return serializeTicket(updatedTicket);
}
