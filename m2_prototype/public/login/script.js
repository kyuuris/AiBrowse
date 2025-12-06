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
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    console.log('login status', res.status, data);

    if (res.ok) {
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        window.location.href = '/login/account.html';
      }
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
      headers: {
        'Content-Type': 'application/json',
      },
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
if (window.location.pathname.endsWith('/account.html')) {
const firstNameInput = document.getElementById('first-name');
const lastNameInput = document.getElementById('last-name');
const emailInput = document.getElementById('email');
const usernameInput = document.getElementById('username');

const newPwInput = document.getElementById('new-password');
const confirmPwInput = document.getElementById('confirm-new-password');
const changePwBtn = document.getElementById('change-password-button');

fetch('/users/account', {
  credentials: 'include'
})
  .then(res => res.json().then(data => ({ ok: res.ok, data })))
  .then(({ ok, data }) => {
    if (!ok) {
      window.location.href = '/login/login.html';
      return;
    }

    if (firstNameInput) firstNameInput.value = data.first_name || '';
    if (lastNameInput) lastNameInput.value = data.last_name || '';
    if (emailInput) emailInput.value = data.email || '';
    if (usernameInput) usernameInput.value = data.username || '';
  })
  .catch(err => {
    console.error('Account error:', err);
    window.location.href = '/login/login.html';
  });

const logoutBtn = document.getElementById('logout-button');
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    fetch('/users/logout', {
      method: 'POST',
      credentials: 'include'
    })
      .then(res => res.json())
      .then(() => {
        window.location.href = '/login/login.html';
      })
      .catch(err => {
        console.error('Logout error:', err);
      });
  });
}


// EDIT / SAVE
const editBtn = document.getElementById('edit-button');
const saveBtn = document.getElementById('save-button');
const editableInputs = [firstNameInput, lastNameInput, emailInput, usernameInput];

if (editBtn && saveBtn) {
  editBtn.addEventListener('click', () => {
    editableInputs.forEach(input => {
      if (input) input.readOnly = false;
    });
    editBtn.style.display = 'none';
    saveBtn.style.display = 'inline-block';
  });

  saveBtn.addEventListener('click', () => {
    const body = {
      first_name: firstNameInput ? firstNameInput.value : '',
      last_name: lastNameInput ? lastNameInput.value : '',
      email: emailInput ? emailInput.value : '',
      username: usernameInput ? usernameInput.value : ''
    };

    fetch('/users/account', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(body)
    })
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          alert(data.message || 'Failed to update account.');
          return;
        }
        alert('Account updated.');

        editableInputs.forEach(input => {
          if (input) input.readOnly = true;
        });
        saveBtn.style.display = 'none';
        editBtn.style.display = 'inline-block';
      })
      .catch(err => {
        console.error('Account update error:', err);
        alert('Error saving account.');
      });
  });
}

if (changePwBtn) {
  changePwBtn.addEventListener('click', async () => {
    const p1 = newPwInput.value;
    const p2 = confirmPwInput.value;

    if (p1 !== p2) {
      alert('Passwords do not match');
      return;
    }

    const res = await fetch('/users/change-password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ newPassword: p1 })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    alert('Password updated');
    newPwInput.value = '';
    confirmPwInput.value = '';
  });
}
}


// Forgot Password
const forgotPasswordForm = document.getElementById('forgot-password-form');
if (forgotPasswordForm) {
forgotPasswordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value;

  try {
    const response = await fetch('/users/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (response.ok) {
      alert(data.message);
    } else {
      alert(data.message || 'Failed to send password reset email.');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('An error occurred. Try again later.');
  }
});
}


// Reset Password Form
const resetPasswordForm = document.getElementById('reset-password-form');
if (resetPasswordForm) {
resetPasswordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (newPassword !== confirmPassword) {
    alert('Passwords do not match!');
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  if (!token) {
    alert('Reset token not found.');
    return;
  }

  try {
    const response = await fetch('/users/reset-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, newPassword }),
    });

    const data = await response.json();

    if (response.ok) {
      alert(data.message);
      window.location.href = '/login/login.html';
    } else {
      alert(data.message || 'Failed to reset password.');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('An error occurred. Try again later.');
  }
});
}


// Toggle password visibility
document.querySelectorAll('.toggle-password').forEach(toggle => {
const targetId = toggle.dataset.target;
const passwordInput = document.getElementById(targetId);
if (passwordInput) {
  toggle.addEventListener('click', () => {
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      toggle.textContent = '🙈';
    } else {
      passwordInput.type = 'password';
      toggle.textContent = '🙉';
    }
  });
}
});