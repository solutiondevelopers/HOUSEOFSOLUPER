import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  CLUB_MENTORS,
  CLUB_PROJECTS,
  DOMAIN_PROFILES,
  DOMAIN_TOPICS,
} from "./mentorshipData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const SESSIONS_FILE = path.join(DATA_DIR, "mentorship-sessions.json");
const ESCALATIONS_FILE = path.join(DATA_DIR, "escalated-doubts.json");

/**
 * Safely read a JSON file, returning fallbackValue if missing or invalid.
 */
async function readJsonFile(filePath, fallbackValue) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallbackValue;
  }
}

/**
 * Persist data to a JSON file, creating parent directories if needed.
 */
async function writeJsonFile(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

/**
 * Find the best matching domain based on explicit selection or message keywords.
 */
function inferDomain(message, selectedDomain) {
  if (selectedDomain && selectedDomain !== "All" && DOMAIN_PROFILES[selectedDomain]) {
    return selectedDomain;
  }

  const lower = message.toLowerCase();
  let bestDomain = "Full Stack";
  let bestScore = 0;

  for (const topic of DOMAIN_TOPICS) {
    let score = 0;
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(" ") ? 2 : 1;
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

  return bestScore > 0 ? bestDomain : "Full Stack";
}

/**
 * Retrieve club mentors for a given domain.
 */
function getMentorsForDomain(domain) {
  const exact = CLUB_MENTORS.filter((m) => m.domain === domain);
  if (exact.length > 0) return exact;
  return CLUB_MENTORS.slice(0, 2);
}

/**
 * Score and find the most relevant topic guide from DOMAIN_TOPICS.
 */
function findMatchingTopic(message, domain) {
  const lower = message.toLowerCase();
  let bestTopic = null;
  let bestScore = 0;

  for (const topic of DOMAIN_TOPICS) {
    let score = topic.domain === domain ? 1 : 0;
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(" ") ? 3 : 2;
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

/**
 * Optional external LLM call when GEMINI_API_KEY or OPENAI_API_KEY is configured.
 */
async function tryGenerateWithLLM({ message, domain, history, mentors }) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;
  if (!geminiKey && !openAiKey) return null;

  const domainInfo = DOMAIN_PROFILES[domain] || DOMAIN_PROFILES["Full Stack"];
  const mentorList = mentors.map((m) => `${m.name} (${m.role}, ${m.skills.join("/")})`).join("; ");
  const systemPrompt = [
    "You are the Solution Developers (Solupers) Club Mentorship AI.",
    `Active Domain: ${domain} (${domainInfo.tagline}).`,
    `Relevant Club Mentors: ${mentorList}.`,
    "Mentor the club member clearly, concisely, and practically on their domain doubt.",
    "Include concrete steps, best practices, and when helpful suggest which club mentor they can connect with.",
  ].join(" ");

  try {
    if (geminiKey) {
      const recentContext = (history || [])
        .slice(-6)
        .map((m) => `${m.role === "user" ? "Member" : "Mentor"}: ${m.text}`)
        .join("\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `${systemPrompt}\n\nRecent conversation:\n${recentContext}\n\nMember question: ${message}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text.trim();
      }
    }

    if (openAiKey) {
      const messages = [
        { role: "system", content: systemPrompt },
        ...(history || []).slice(-6).map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.text,
        })),
        { role: "user", content: message },
      ];

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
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

/**
 * Deterministic local mentorship response engine so the chatbot works offline/without API keys.
 */
function buildLocalMentorReply({ message, domain, mentors }) {
  const lower = message.toLowerCase().trim();
  const profile = DOMAIN_PROFILES[domain] || DOMAIN_PROFILES["Full Stack"];
  const primaryMentor = mentors[0];

  if (/^(hi|hello|hey|yo|namaste|help)\b/.test(lower) && lower.length < 35) {
    return {
      text: [
        `Welcome to **${domain} Mentorship**! Here is how I can help you right now:`,
        `- **Unblock technical doubts** across ${profile.stack.slice(0, 4).join(", ")}`,
        `- **Share a learning roadmap** tailored to Solution Developers club projects`,
        `- **Match you with a club lead** (e.g., ${primaryMentor.name}, ${primaryMentor.role}) for deeper 1:1 reviews`,
        `\nAsk your specific question or pick one of the prompts below!`,
      ].join("\n"),
      followUps: profile.starterQuestions.slice(0, 2),
      mode: "domain-engine",
    };
  }

  if (/\b(roadmap|learn|beginner|start|path|skill|grow)\b/.test(lower)) {
    return {
      text: [
        `**${domain} Mentorship Roadmap** (${profile.tagline}):`,
        ...profile.roadmap,
        `\n**Pro Tip:** Apply each milestone on a club build or reach out to **${primaryMentor.name}** (${primaryMentor.role}) for feedback.`,
      ].join("\n"),
      followUps: [
        `Which club project uses ${domain} skills?`,
        profile.starterQuestions[0],
      ],
      mode: "domain-engine",
    };
  }

  if (/\b(mentor|lead|who|contact|reach|review|1:1)\b/.test(lower)) {
    const mentorLines = mentors.map(
      (m) => `- **${m.name}** — ${m.role} (${m.location}) | Skills: ${m.skills.join(", ")}`
    );
    return {
      text: [
        `Here are your **${domain} Mentors** in Solution Developers:`,
        ...mentorLines,
        `\nYou can also click **"Escalate to Lead"** below any answer to log your doubt directly for review.`,
      ].join("\n"),
      followUps: profile.starterQuestions.slice(0, 2),
      mode: "domain-engine",
    };
  }

  if (/\b(project|edu-advisory|digi-traffic|devforge|contribute|repo)\b/.test(lower)) {
    const projectLines = CLUB_PROJECTS.map(
      (p) => `- **${p.title}** [${p.tags.join(", ")}]: ${p.desc}`
    );
    return {
      text: [
        `Here are active **Solution Developers Projects** where you can practice **${domain}**:`,
        ...projectLines,
        `\nPick one aligned with ${profile.stack.slice(0, 3).join(", ")}, inspect its open issues, and start with a small scoped PR.`,
      ].join("\n"),
      followUps: [
        `Give me the ${domain} learning roadmap`,
        profile.starterQuestions[1] || profile.starterQuestions[0],
      ],
      mode: "domain-engine",
    };
  }

  if (/\b(error|bug|crash|fail|broken|not working|debug|issue|exception|fix)\b/.test(lower)) {
    const topic = findMatchingTopic(message, domain);
    return {
      text: [
        `Let's debug your **${domain}** issue systematically:`,
        `1. **Isolate the boundary**: Check whether the failure is in input validation, state/render, network/API payload, or runtime environment.`,
        `2. **Reproduce minimally**: Log the exact error message, HTTP status/stack trace, and minimal reproduction steps.`,
        `3. **Domain Guidance (${topic.title})**:\n${topic.answer.slice(1).join("\n")}`,
        `\nShare the exact error message or snippet here and I will help narrow it down!`,
      ].join("\n"),
      followUps: topic.followUps,
      mode: "domain-engine",
    };
  }

  const matchedTopic = findMatchingTopic(message, domain);
  return {
    text: [
      `**${matchedTopic.title}** (${domain} Mentorship):`,
      ...matchedTopic.answer,
      `\n*Need a deeper code/architecture review? Connect with **${primaryMentor.name}** (${primaryMentor.role}).*`,
    ].join("\n"),
    followUps: matchedTopic.followUps,
    mode: "domain-engine",
  };
}

/**
 * Return domain metadata, starter questions, and mentor roster.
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
 * Fetch persisted messages for a mentorship session.
 */
export async function getSessionHistory(sessionId) {
  const sessions = await readJsonFile(SESSIONS_FILE, {});
  return sessions[sessionId] || { sessionId, domain: "All", messages: [], updatedAt: null };
}

/**
 * Clear a mentorship session's history.
 */
export async function clearSessionHistory(sessionId) {
  const sessions = await readJsonFile(SESSIONS_FILE, {});
  delete sessions[sessionId];
  await writeJsonFile(SESSIONS_FILE, sessions);
  return { cleared: true, sessionId };
}

/**
 * Process a mentorship chat message, generate guidance, and persist session state.
 */
export async function handleMentorshipChat({ sessionId, memberName = "Club Member", domain = "All", message }) {
  const cleanMessage = (message || "").trim();
  if (!cleanMessage) {
    throw new Error("Message cannot be empty.");
  }

  const activeSessionId = sessionId || crypto.randomUUID();
  const resolvedDomain = inferDomain(cleanMessage, domain);
  const mentors = getMentorsForDomain(resolvedDomain);

  const sessions = await readJsonFile(SESSIONS_FILE, {});
  const existingSession = sessions[activeSessionId] || {
    sessionId: activeSessionId,
    memberName,
    domain,
    messages: [],
  };

  const llmText = await tryGenerateWithLLM({
    message: cleanMessage,
    domain: resolvedDomain,
    history: existingSession.messages,
    mentors,
  });

  const profile = DOMAIN_PROFILES[resolvedDomain] || DOMAIN_PROFILES["Full Stack"];
  const reply = llmText
    ? {
        text: llmText,
        followUps: profile.starterQuestions.slice(0, 2),
        mode: process.env.GEMINI_API_KEY ? "gemini-llm" : "openai-llm",
      }
    : buildLocalMentorReply({ message: cleanMessage, domain: resolvedDomain, mentors });

  const now = new Date().toISOString();
  const userEntry = {
    id: crypto.randomUUID(),
    role: "user",
    text: cleanMessage,
    domain: resolvedDomain,
    timestamp: now,
  };
  const mentorEntry = {
    id: crypto.randomUUID(),
    role: "mentor",
    text: reply.text,
    domain: resolvedDomain,
    mentors: mentors.slice(0, 2),
    followUps: reply.followUps,
    mode: reply.mode,
    timestamp: now,
  };

  existingSession.memberName = memberName;
  existingSession.domain = domain;
  existingSession.messages = [...existingSession.messages, userEntry, mentorEntry].slice(-50);
  existingSession.updatedAt = now;

  sessions[activeSessionId] = existingSession;
  await writeJsonFile(SESSIONS_FILE, sessions);

  return {
    sessionId: activeSessionId,
    resolvedDomain,
    reply: mentorEntry,
  };
}

/**
 * Escalate an unresolved doubt to a domain lead and persist a tracked ticket.
 */
export async function escalateDoubt({ sessionId, memberName = "Club Member", domain = "Full Stack", doubt }) {
  const cleanDoubt = (doubt || "").trim();
  if (!cleanDoubt) {
    throw new Error("Doubt description cannot be empty.");
  }

  const resolvedDomain = DOMAIN_PROFILES[domain] ? domain : "Full Stack";
  const mentors = getMentorsForDomain(resolvedDomain);
  const assignedLead = mentors[0];

  const escalations = await readJsonFile(ESCALATIONS_FILE, []);
  const ticket = {
    ticketId: `SOL-${Math.floor(1000 + Math.random() * 9000)}`,
    sessionId: sessionId || null,
    memberName,
    domain: resolvedDomain,
    assignedLead: assignedLead.name,
    assignedRole: assignedLead.role,
    doubt: cleanDoubt,
    status: "Queued for Mentor Review",
    createdAt: new Date().toISOString(),
  };

  escalations.push(ticket);
  await writeJsonFile(ESCALATIONS_FILE, escalations);
  return ticket;
}
