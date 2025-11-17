// who is logged in
async function getCurrentUser() {
  try {
    const res = await fetch('/users/me', {
      credentials: 'include'
    });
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
    if (me.loggedIn) {
      navUserLink.textContent = 'Account';
      navUserLink.href = '/login/account.html';
    } else {
      navUserLink.textContent = 'Login';
      navUserLink.href = '/login/login.html';
    }
    navUserLink.classList.remove('hidden');
  }
});

// SEARCH LOGIC
let form = document.getElementById("search_form");
let results = document.getElementById("results");
let countEl = document.getElementById("count");
let qInput = document.getElementById("q");

// limit to alphanumeric and max 40 chars
qInput.addEventListener("input", () => {
  qInput.value = qInput.value
    .replace(/[^A-Za-z0-9 ]/g, "")
    .slice(0, 40);
});

let categoryInput = document.getElementById("category");
(function prefillFromURL() {
  const sp = new URLSearchParams(location.search);
  qInput.value = sp.get("q") || "";
  if (categoryInput) categoryInput.value = sp.get("category") || "";
})();

// when user goes back/forward, sync inputs and results
window.addEventListener("popstate", () => {
  const sp = new URLSearchParams(location.search);
  qInput.value = sp.get("q") || "";
  if (categoryInput) categoryInput.value = sp.get("category") || "";
  runSearch(location.search);
});

// function to run the search
async function runSearch(params = "") {
  const res = await fetch("/search" + params);
  const data = await res.json();
  const items = data; // backend returns an array

  countEl.textContent = items.length + " result(s)";

  results.innerHTML = items
    .map(item => {
      return `
        <div class="card">
          <img src="${item.thumbnail_url || item.image_url || ''}" alt="">
          <div>
            <h3><a href="/details.html?id=${item.id}">${item.name}</a></h3>
            <p>${item.short_description || ""}</p>
            <p class="details">
              category: ${item.category} | use_case: ${item.use_case || "-"} | ${item.pricing || ""}/${item.platform}
              ${item.website_url ? ` | <a href="${item.website_url}" target="_blank">Go</a>` : ""}
            </p>
          </div>
        </div>
      `;
    })
    .join("");
}

// listen for form submit
form.addEventListener("submit", function (e) {
  e.preventDefault();
  const q = document.getElementById("q").value.trim();
  const category = document.getElementById("category").value;

  let params = "";
  if (q || category) {
    params = "?" + new URLSearchParams({ q, category }).toString();
  }

  history.pushState(null, "", params);
  runSearch(params);
});

runSearch(location.search);

window.addEventListener("popstate", () => {
  runSearch(location.search);
});
