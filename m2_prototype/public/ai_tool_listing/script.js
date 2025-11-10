// Helpers
function getQueryId(param) {
  const url = new URL(window.location.href);
  const raw = url.searchParams.get(param);
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}

function setDisabled(el, disabled) {
  if (el) el.disabled = disabled;
}

// Allowed enums (must match DB)
const CATEGORIES = ['academic_assistance','productivity','career_development','mental_health','creative_tools'];
const PLATFORMS = ['web','api','desktop','mobile'];

// CREATE/EDIT TOOL PAGE
// ===============================
const listingForm = document.getElementById("listingForm");

if (listingForm) {
  listingForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const nameInput = document.getElementById("name");
    const categoryInput = document.getElementById("category");
    const descInput = document.getElementById("description");
    const websiteInput = document.getElementById("website");
    const platformInput = document.getElementById("platform");
    const submitBtn = listingForm.querySelector("button[type=submit]");

    const name = nameInput.value.trim();
    const category = categoryInput.value.trim();
    const short_description = descInput.value.trim();
    const website_url = websiteInput.value.trim();
    const platform = (platformInput?.value || "web").trim();

    if (!name || !category || !short_description || !website_url) {
      alert("All fields are required.");
      return;
    }
    if (!CATEGORIES.includes(category)) {
      alert("Invalid category.");
      return;
    }
    if (!PLATFORMS.includes(platform)) {
      alert("Invalid platform.");
      return;
    }

    // Build payload for /tools endpoints
    const payload = {
      name,
      short_description,
      category,
      platform,
      website_url,
      use_case: null,
      features: null,
      image_url: null,
    };

    const toolId = getQueryId("id");
    const url = toolId ? `/tools/${toolId}` : "/tools";
    const method = toolId ? "PUT" : "POST";

    setDisabled(submitBtn, true);

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await safeJson(res);

      if (res.status === 409) {
        alert((data && data.message) || "Tool already exists.");
      } else if (res.ok) {
        alert((data && data.message) || "Tool saved.");
        window.location.href = "/index.html";
      } else {
        const msg = (data && data.message) || (data && data.error) || `Error (${res.status}).`;
        alert(msg);
      }
    } catch (err) {
      console.error("Error:", err);
      alert("Failed to save tool.");
    } finally {
      setDisabled(submitBtn, false);
    }
  });
}

// REVIEWS SECTION
// ===============================
const reviewForm = document.getElementById("reviewForm");

if (reviewForm) {
  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const reviewTextInput = document.getElementById("reviewText");
    const ratingInput = document.getElementById("rating");
    const submitBtn = reviewForm.querySelector("button[type=submit]");

    const reviewText = reviewTextInput.value.trim();
    const ratingNum = Number(ratingInput.value);
    const toolId = getQueryId("tool_id"); // expect ?tool_id=123

    if (!toolId) { alert("Missing tool id."); return; }
    if (!reviewText) { alert("Review text required."); return; }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      alert("Rating must be 1–5.");
      return;
    }

    setDisabled(submitBtn, true);

    try {
      const res = await fetch("/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool_id: toolId, reviewText, rating: ratingNum }),
      });

      const data = await safeJson(res);

      if (res.ok) {
        alert((data && data.message) || "Review submitted.");
        window.location.reload();
      } else {
        const msg = (data && data.message) || (data && data.error) || `Error (${res.status}).`;
        alert(msg);
      }
    } catch (err) {
      console.error("Error:", err);
      alert("Could not submit review.");
    } finally {
      setDisabled(submitBtn, false);
    }
  });
}
