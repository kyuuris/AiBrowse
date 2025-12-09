// who is logged in
async function getCurrentUser() {
  try {
    const res = await fetch('/users/me', { credentials: 'include' });
    return await res.json();
  } catch (err) {
    console.error('getCurrentUser error', err);
    return { loggedIn: false };
  }
}

// navbar + footer
document.addEventListener('DOMContentLoaded', async () => {
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  const navUserLink = document.querySelector('.navbar-right .nav-user-link');
  const me = await getCurrentUser();

  if (navUserLink) {
    navUserLink.textContent = me.loggedIn ? 'Account' : 'Login';
    navUserLink.href = me.loggedIn ? '/login/account.html' : '/login/login.html';
    navUserLink.classList.remove('hidden');
  }
});

// SEARCH LOGIC
let form = document.getElementById("search_form");
let results = document.getElementById("results");
let countEl = document.getElementById("count");
let qInput = document.getElementById("q");
let categoryInput = document.getElementById("category");

// qInput guard
if (qInput) {
  qInput.addEventListener("input", () => {
    qInput.value = qInput.value.replace(/[^A-Za-z0-9 ]/g, "").slice(0, 40);
  });

  (function prefillFromURL() {
    const sp = new URLSearchParams(location.search);
    qInput.value = sp.get("q") || "";
    if (categoryInput) categoryInput.value = sp.get("category") || "";
  })();
}

// sync back/forward
window.addEventListener("popstate", () => {
  if (!qInput) return;
  const sp = new URLSearchParams(location.search);
  qInput.value = sp.get("q") || "";
  if (categoryInput) categoryInput.value = sp.get("category") || "";
  runSearch(location.search);
});

// search
async function runSearch(params = "") {
  if (!results) return;

  const res = await fetch("/search" + params);
  const items = await res.json();

  if (countEl) countEl.textContent = items.length + " result(s)";

  results.innerHTML = items.map(item => `
    <div class="card">
      <img src="${item.thumbnail_url || item.image_url || ''}" alt="">
      <div>
        <h3><a href="/details.html?id=${item.id}">${item.name}</a></h3>
        <p>${item.short_description || ""}</p>
        <p class="details">
          category: ${item.category} | use_case: ${item.use_case || "-"} | ${item.platform}
          ${item.website_url ? ` | <a href="${item.website_url}" target="_blank">Go</a>` : ""}
        </p>
      </div>
    </div>
  `).join("");
}

// only bind search if search_form exists
if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const q = qInput ? qInput.value.trim() : "";
    const category = categoryInput ? categoryInput.value : "";

    let params = "";
    if (q || category) {
      params = "?" + new URLSearchParams({ q, category }).toString();
    }

    history.pushState(null, "", params);
    runSearch(params);
  });

  runSearch(location.search);
}

// DETAILS PAGE + REVIEWS
if (window.location.pathname.endsWith("/details.html")) {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const detailEl = document.getElementById("detail");
  const reviewsEl = document.getElementById("reviews");
  const reviewForm = document.getElementById("reviewForm");

  loadDetails();
  loadReviews();

  // LOGIN REQUIRED FOR REVIEW FORM
  (async () => {
    const me = await getCurrentUser();
    if (!me.loggedIn && reviewForm) {
      reviewForm.innerHTML = `
        <p>You need to log in to post a review.</p>
        <a href="/login/login.html">Login</a>
      `;
    }
  })();

  function loadDetails() {
    fetch("/item/" + encodeURIComponent(id))
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(item => {
        detailEl.innerHTML = `
          <div class="detail">
            <img class="thumb" src="${item.thumbnail_url || item.image_url || "/images/placeholder.png"}" alt="">
            <section>
              <h2>${item.name}</h2>
              <p class="muted">category: ${item.category} · platform: ${item.platform}</p>
              <p>${item.short_description || ""}</p>
              ${item.features ? `<p><strong>Features:</strong> ${item.features}</p>` : ""}
              ${item.use_case ? `<p><strong>Use case:</strong> ${item.use_case}</p>` : ""}
              ${item.website_url ? `<p><a href="${item.website_url}" target="_blank" rel="noopener">Visit site</a></p>` : ""}
            </section>
          </div>
        `;
      })
      .catch(() => {
        detailEl.innerHTML = "<p>Error loading details.</p>";
      });
  }

  async function loadReviews() {
    reviewsEl.innerHTML = "Loading...";

    try {
      const res = await fetch(`/reviews/${id}`);
      const data = await res.json();

      if (!data.length) {
        reviewsEl.innerHTML = "<p>No reviews yet.</p>";
        return;
      }

      reviewsEl.innerHTML = data.map(r => `
        <div class="review-card">
          <p class="review-rating">${"⭐".repeat(r.rating)}</p>
          <p>${r.reviewText}</p>
          <p class="review-date">${new Date(r.created_at).toLocaleDateString()}</p>
        </div>
      `).join("");
    } catch {
      reviewsEl.innerHTML = "<p>Error loading reviews.</p>";
    }
  }

  reviewForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const reviewText = document.getElementById("reviewText")?.value.trim();
    const rating = document.getElementById("rating")?.value;

    if (!reviewText || !rating) {
      alert("All fields required.");
      return;
    }

    try {
      const res = await fetch("/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool_id: id, reviewText, rating }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.message);
        return;
      }

      reviewForm.reset();
      loadReviews();
    } catch {
      alert("Error submitting review.");
    }
  });
}