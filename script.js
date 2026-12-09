const API_BASE = "[https://bevs-novel.onrender.com](https://bevs-novel.onrender.com)";

// Comments State & Elements
let novelComments = JSON.parse(localStorage.getItem("readingNookComments") || "{}");

const commentForm = document.getElementById("commentForm");
const commentAuthor = document.getElementById("commentAuthor");
const commentInput = document.getElementById("commentInput");
const commentCharCount = document.getElementById("commentCharCount");
const commentsList = document.getElementById("commentsList");
const commentsCount = document.getElementById("commentsCount");

function saveComments() {
  localStorage.setItem("readingNookComments", JSON.stringify(novelComments));
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function fetchCommentsFromServer(novelId) {
  try {
    const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(novelId)}`);
    if (!res.ok) throw new Error("Failed to fetch comments");
    const data = await res.json();
    novelComments[novelId] = Array.isArray(data) ? data : [];
    saveComments();
  } catch (err) {
    novelComments[novelId] = novelComments[novelId] || [];
  }
}

async function renderNovelComments(novelId) {
  await fetchCommentsFromServer(novelId);
  const list = novelComments[novelId] || [];

  if (commentsCount) {
    commentsCount.textContent = `(${list.length})`;
  }

  if (!commentsList) return;

  if (list.length === 0) {
    commentsList.innerHTML = `<p class="text-sm text-muted">No comments yet. Leave the first note!</p>`;
    return;
  }

  commentsList.innerHTML = list
    .map(
      (c) => `
      <div class="p-3.5 rounded-2xl bg-white border border-sand">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="font-semibold text-sm text-ink">${escapeHtml(c.author || "Reader")}</span>
          <div class="flex items-center gap-2">
            <span class="text-xs text-muted">${escapeHtml(c.date || "")}</span>
            <button
              type="button"
              data-comment-id="${escapeHtml(c.id)}"
              class="delete-comment-btn text-xs text-muted hover:text-terracotta"
              title="Delete comment"
            >&times;</button>
          </div>
        </div>
        <p class="text-sm text-ink/90 whitespace-pre-line">${escapeHtml(c.text || "")}</p>
      </div>
    `
    )
    .join("");

  commentsList.querySelectorAll(".delete-comment-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const commentId = btn.dataset.commentId;
      try {
        await fetch(
          `${API_BASE}/api/comments/${encodeURIComponent(novelId)}/${encodeURIComponent(commentId)}`,
          { method: "DELETE" }
        );
      } catch (err) {
        // Fallback if offline
      }
      novelComments[novelId] = (novelComments[novelId] || []).filter((c) => c.id !== commentId);
      saveComments();
      await renderNovelComments(novelId);
    });
  });
}

if (commentInput && commentCharCount) {
  commentCharCount.textContent = `${commentInput.value.length} / 600`;
  commentInput.addEventListener("input", () => {
    commentCharCount.textContent = `${commentInput.value.length} / 600`;
  });
}

if (commentForm) {
  commentForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const activeNovel =
      typeof currentBook !== "undefined" && currentBook
        ? currentBook
        : typeof activeNovelId !== "undefined" && activeNovelId
        ? { id: activeNovelId }
        : null;

    const novelId = activeNovel?.id || "after-the-rain-a-warm-cup";
    const text = (commentInput ? commentInput.value : "").trim();
    if (!text) return;

    const author = (commentAuthor ? commentAuthor.value : "").trim() || "Reader";

    try {
      const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(novelId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, text }),
      });

      if (res.ok) {
        const savedComment = await res.json();
        novelComments[novelId] = [savedComment, ...(novelComments[novelId] || [])];
        saveComments();
      } else {
        throw new Error("Server rejected comment");
      }
    } catch (err) {
      novelComments[novelId] = [
        {
          id: `${Date.now()}`,
          author,
          text,
          date: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        },
        ...(novelComments[novelId] || []),
      ];
      saveComments();
    }

    if (commentInput) commentInput.value = "";
    if (commentCharCount) commentCharCount.textContent = "0 / 600";
    await renderNovelComments(novelId);
  });
}