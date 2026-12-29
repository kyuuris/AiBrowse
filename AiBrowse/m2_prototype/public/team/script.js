async function getCurrentUser() {
  try {
    const res = await fetch('/users/me', { credentials: 'include' });
    return await res.json();
  } catch {
    return { loggedIn: false };
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  const navUserLink = document.querySelector(
    '.navbar-right .nav-user-link'
  );

  const me = await getCurrentUser();

  if (navUserLink) {
    if (me.loggedIn) {
      navUserLink.textContent ='Account';
      navUserLink.href = '/login/account.html';
    } else {
      navUserLink.textContent = 'Login';
      navUserLink.href = '/login/login.html';
    }
    navUserLink.classList.remove('hidden');
  }
});
