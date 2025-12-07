/* USER LIST PAGE */
if (window.location.pathname.endsWith("/admin/users.html")) {
  const tableBody = document.getElementById("user-table-body");

  async function loadUsers() {
    try {
      const res = await fetch("/admin/users");

      if (!res.ok) {
        tableBody.innerHTML = "<tr><td colspan='5'>Access denied</td></tr>";
        return;
      }

      const users = await res.json();

      if (!users.length) {
        tableBody.innerHTML = "<tr><td colspan='5'>No users found</td></tr>";
        return;
      }

      tableBody.innerHTML = users.map(u => `
        <tr>
          <td>${u.id}</td>
          <td>${u.username}</td>
          <td>${u.email}</td>
          <td>${u.role}</td>
          <td><a href="/login/account.html?id=${u.id}">Edit</a></td>
        </tr>
      `).join("");

    } catch {
      tableBody.innerHTML = "<tr><td colspan='5'>Error loading users</td></tr>";
    }
  }

  loadUsers();
}