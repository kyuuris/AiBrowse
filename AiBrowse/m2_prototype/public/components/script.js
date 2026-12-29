console.log("NAVBAR SCRIPT LOADED");

async function loadNavbar() {
  const container = document.getElementById("navbar-container");
  if (!container) return;

  const res = await fetch("/components/navbar.html");
  container.innerHTML = await res.text();

  activateNavbarLinks();
}

// this runs AFTER navbar html is injected
async function activateNavbarLinks() {
  const me = await getCurrentUser?.();
  if (!me) return;

  const userLink = document.getElementById("nav-user-link");
  const adminLink = document.getElementById("nav-admin-link");

  if (userLink) {
    if (me.loggedIn) {
      userLink.textContent = "Account";
      userLink.href = "/login/account.html";
    } else {
      userLink.textContent = "Login";
      userLink.href = "/login/login.html";
    }
    userLink.classList.remove("hidden");
  }

  if (adminLink && me.loggedIn && me.user?.role === "admin") {
    adminLink.classList.remove("hidden");
  }
}

// start loading
loadNavbar();