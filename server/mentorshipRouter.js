import process from "node:process";
import {
  clearSessionHistory,
  escalateDoubt,
  getDomainsOverview,
  getSessionHistory,
  handleMentorshipChat,
} from "./mentorshipEngine.js";

const MAX_BODY_BYTES = 64 * 1024;

/**
 * Parse a JSON request body from an IncomingMessage stream.
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request payload too large."));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });

    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON payload."));
      }
    });

    req.on("error", reject);
  });
}

/**
 * Send a JSON response with standard headers.
 */
function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.end(JSON.stringify(payload));
}

/**
 * Handle `/api/mentorship/*` requests. Returns true if handled, false otherwise.
 */
export async function handleMentorshipRequest(req, res) {
  const urlPath = (req.url || "").split("?")[0];
  if (!urlPath.startsWith("/api/mentorship")) {
    return false;
  }

  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return true;
  }

  try {
    if (req.method === "GET" && urlPath === "/api/mentorship/health") {
      sendJson(res, 200, {
        status: "ok",
        service: "soluper-mentorship-api",
        llmEnabled: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
      });
      return true;
    }

    if (req.method === "GET" && urlPath === "/api/mentorship/domains") {
      sendJson(res, 200, getDomainsOverview());
      return true;
    }

    const sessionMatch = urlPath.match(/^\/api\/mentorship\/sessions\/([a-zA-Z0-9_-]+)$/);
    if (sessionMatch) {
      const sessionId = decodeURIComponent(sessionMatch[1]);
      if (req.method === "GET") {
        const session = await getSessionHistory(sessionId);
        sendJson(res, 200, session);
        return true;
      }
      if (req.method === "DELETE") {
        const result = await clearSessionHistory(sessionId);
        sendJson(res, 200, result);
        return true;
      }
    }

    if (req.method === "POST" && urlPath === "/api/mentorship/chat") {
      const body = await readJsonBody(req);
      const result = await handleMentorshipChat(body);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === "POST" && urlPath === "/api/mentorship/escalate") {
      const body = await readJsonBody(req);
      const ticket = await escalateDoubt(body);
      sendJson(res, 201, { ticket });
      return true;
    }

    sendJson(res, 404, { error: "Mentorship endpoint not found." });
    return true;
  } catch (err) {
    const status = err.message === "Message cannot be empty." || err.message === "Doubt description cannot be empty." ? 400 : 500;
    sendJson(res, status, { error: err.message || "Internal server error." });
    return true;
  }
}
