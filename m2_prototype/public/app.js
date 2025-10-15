form = document.getElementById("search_form");
results = document.getElementById("results");
countEl = document.getElementById("count");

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
          <img src="${item.image_url || '/images/placeholder.png'}" alt="">
          <div>
            <h3>${item.name}</h3>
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

  runSearch(params);
});

// load all results when page first loads
runSearch();
