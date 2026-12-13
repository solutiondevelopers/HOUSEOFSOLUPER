import http from "node:http";
import process from "node:process";
import { handleMentorshipRequest } from "./mentorshipRouter.js";

const PORT = Number(process.env.PORT || 3001);

const server = http.createServer(async (req, res) => {
  const handled = await handleMentorshipRequest(req, res);
  if (!handled) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Not found" }));
  }
});

server.listen(PORT, () => {
  console.log(`Solupers Mentorship API listening on http://localhost:${PORT}`);
});
