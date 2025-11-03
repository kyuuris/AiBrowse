form = document.getElementById("search_form");
results = document.getElementById("results");
countEl = document.getElementById("count");
qInput = document.getElementById("q");

// limit to alphanumeric and max 40 chars
qInput.addEventListener("input", () => {
  qInput.value = qInput.value
    .replace(/[^A-Za-z0-9 ]/g, "")
    .slice(0, 40);
});

categoryInput = document.getElementById("category");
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
  res = await fetch("/search" + params);

  data = await res.json();
  items = data; // our backend returns an array

  countEl.textContent = items.length + " result(s)";

  // show results
  results.innerHTML = items
    .map(item => {
      return `
        <div class="card">
          <img src="${item.thumbnail_url || item.image_url}" alt="">
          <div>
            <h3><a href="/details.html?id=${item.id}">${item.name}</a></h3>
            <p>${item.short_description || ""}</p>
            <p class="details">
              category: ${item.category} | use_case: ${item.use_case || "-"} | ${item.pricing}/${item.platform}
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
  q = document.getElementById("q").value.trim();
  category = document.getElementById("category").value;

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

// account page
if (window.location.pathname === '/account.html') {
  fetch('/users/account')
    .then(response => response.json())
    .then(data => {
      if (data.username && data.email) {
        document.getElementById('account-username').textContent = data.username;
        document.getElementById('account-email').textContent = data.email;
      } else {
        alert('Failed to load account information.');
        window.location.href = '/login/login.html'; // Redirect to login if not logged in or data missing
      }
    })
    .catch(error => {
      console.error('Error fetching account data:', error);
      alert('Error loading account information.');
      window.location.href = '/login/login.html'; // Redirect to login on error
    });

  document.getElementById('logout-button').addEventListener('click', function() {
    fetch('/users/logout', {
      method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
      if (data.message) {
        alert(data.message);
        window.location.href = '/login/login.html'; // Redirect to login after logout
      } else {
        alert('Logout failed.');
      }
    })
    .catch(error => {
      console.error('Error during logout:', error);
      alert('Error during logout.');
    });
  });
}


