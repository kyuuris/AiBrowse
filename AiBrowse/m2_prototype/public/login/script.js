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

document.addEventListener('DOMContentLoaded', async () => {
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  const navUserLink = document.querySelector('.navbar-right .nav-user-link');

  if (navUserLink) {
    let me = { loggedIn: false };

    try {
      me = await getCurrentUser();
    } catch (err) {
      console.error('navbar getCurrentUser error', err);
    }

    if (me.loggedIn) {
      navUserLink.textContent = 'Account';
      navUserLink.setAttribute('href', '/login/account.html');
    } else {
      navUserLink.textContent = 'Login';
      navUserLink.setAttribute('href', '/login/login.html');
    }

    navUserLink.classList.remove('hidden');
  }
});

// LOGIN
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    try {
      const res = await fetch('/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (res.ok) {
        window.location.href = data.redirectUrl || '/login/account.html';
      } else {
        alert(data.message || 'Login failed.');
      }
    } catch (err) {
      console.error('Login error:', err);
      alert('Login error.');
    }
  });
}

// REGISTER
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const password = document.getElementById('password').value;
    const passwordRepeat = document.getElementById('password-repeat').value;

    if (password !== passwordRepeat) {
      alert('Passwords do not match!');
      return;
    }

    const data = {
      first_name: document.getElementById('first_name').value.trim(),
      last_name: document.getElementById('last_name').value.trim(),
      uname: document.getElementById('username').value.trim(),
      email: document.getElementById('email').value.trim(),
      psw: password.trim()
    };

    fetch('/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        alert('Registration successful!');
        window.location.href = '/login/login.html';
      } else {
        alert(data.message || 'Registration failed.');
      }
    })
    .catch(error => {
      console.error('Error:', error);
      alert('An error occurred during registration.');
    });
  });
}

// ACCOUNT PAGE
if (window.location.pathname.endsWith("/account.html")) {

  const params = new URLSearchParams(location.search);
  const targetId = params.get("id");

  const firstName = document.getElementById("first-name");
  const lastName = document.getElementById("last-name");
  const email = document.getElementById("email");
  const username = document.getElementById("username");

  const newPassword = document.getElementById("new_password");
  const repeatPassword = document.getElementById("repeat_password");

  const editBtn = document.getElementById("edit-button");
  const saveBtn = document.getElementById("save-button");
  const logoutBtn = document.getElementById("logout-button");
  if (targetId) logoutBtn.style.display = "none";

  function setReadonly(state) {
    firstName.readOnly = state;
    lastName.readOnly = state;
    email.readOnly = state;
    username.readOnly = state;
    newPassword.readOnly = state;
    repeatPassword.readOnly = state;
  }

  async function loadData() {
    if (targetId) {
      const res = await fetch(`/admin/user/${targetId}`);
      const u = await res.json();

      firstName.value = u.first_name;
      lastName.value = u.last_name;
      email.value = u.email;
      username.value = u.username;
      return;
    }

    const res = await fetch("/users/account", { credentials:"include" });
    if (!res.ok) {
      window.location.href = "/login/login.html";
      return;
    }

    const u = await res.json();
    firstName.value = u.first_name;
    lastName.value = u.last_name;
    email.value = u.email;
    username.value = u.username;
  }

  editBtn.addEventListener("click", () => {
    setReadonly(false);
    editBtn.style.display = "none";
    saveBtn.style.display = "inline-block";
  });

  saveBtn.addEventListener("click", async () => {
    if (newPassword.value.trim() !== repeatPassword.value.trim()) {
      alert("Passwords do not match.");
      return;
    }

    const body = {
      first_name: firstName.value.trim(),
      last_name: lastName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim()
    };

    if (newPassword.value.trim()) {
      body.new_password = newPassword.value.trim();
    }

    if (targetId) {
      await fetch(`/admin/user/${targetId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      window.location.href = "/admin/users.html";
      return;
    }

    await fetch("/users/account", {
      method: "PUT",
      headers: { "Content-Type":"application/json" },
      credentials: "include",
      body: JSON.stringify(body)
    });

    setReadonly(true);
    saveBtn.style.display = "none";
    editBtn.style.display = "inline-block";

    newPassword.value = "";
    repeatPassword.value = "";
  });

  loadData();

  if (!targetId && logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      fetch("/users/logout", {
        method: "POST",
        credentials: "include"
      }).then(() => {
        window.location.href = "/login/login.html";
      });
    });
  }
}

const forgotPasswordForm = document.getElementById('forgot-password-form');

if (forgotPasswordForm) {
  forgotPasswordForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (document.getElementById("pw1")) {
      return;
    }

    const emailInput = document.getElementById("email");
    const email = emailInput.value;

    emailInput.style.display = "none";
    forgotPasswordForm.querySelector("button").style.display = "none";

    forgotPasswordForm.insertAdjacentHTML("beforeend", `
      <div class="label-input-group">
        <label>New Password</label>
        <input type="password" id="pw1">
      </div>

      <div class="label-input-group">
        <label>Repeat Password</label>
        <input type="password" id="pw2">
      </div>

      <button id="pwSubmitBtn" type="button">Update Password</button>
    `);

    const pwSubmitBtn = document.getElementById("pwSubmitBtn");

    pwSubmitBtn.addEventListener("click", async () => {
      const pw1 = document.getElementById("pw1").value;
      const pw2 = document.getElementById("pw2").value;

      if (pw1 !== pw2) {
        alert("Passwords do not match");
        return;
      }

      const res = await fetch("/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword: pw1 })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message);
        return;
      }

      alert("Password updated.");
      window.location.href = "/login/login.html";
    });
  });
}

document.querySelectorAll('.toggle-password').forEach(toggle => {
  const targetId = toggle.dataset.target;
  const passwordInput = document.getElementById(targetId);

  if (passwordInput) {
    toggle.textContent = '🙈';

    toggle.addEventListener('click', () => {
      const hidden = passwordInput.type === 'password';

      passwordInput.type = hidden ? 'text' : 'password';
      toggle.textContent = hidden ? '🙉' : '🙈';
    });
  }
});