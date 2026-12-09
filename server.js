const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "comments.json");

app.use(cors());
app.use(express.json());

function readComments() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({}, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeComments(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.get("/api/comments/:novelId", (req, res) => {
  const all = readComments();
  res.json(all[req.params.novelId] || []);
});

app.post("/api/comments/:novelId", (req, res) => {
  const { author, text, chapterLabel } = req.body || {};
  const cleanText = String(text || "").trim();
  if (!cleanText) {
    return res.status(400).json({ error: "Comment text is required." });
  }

  const all = readComments();
  const novelId = req.params.novelId;
  if (!Array.isArray(all[novelId])) {
    all[novelId] = [];
  }

  const newComment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author: String(author || "Reader").trim().slice(0, 40) || "Reader",
    text: cleanText.slice(0, 600),
    chapterLabel: chapterLabel ? String(chapterLabel).slice(0, 40) : null,
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  all[novelId].unshift(newComment);
  writeComments(all);
  res.status(201).json(newComment);
});

app.delete("/api/comments/:novelId/:commentId", (req, res) => {
  const all = readComments();
  const { novelId, commentId } = req.params;
  all[novelId] = (all[novelId] || []).filter((c) => c.id !== commentId);
  writeComments(all);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Bevs Novel comments server running on http://localhost:${PORT}`);
});