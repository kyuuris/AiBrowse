import express from "express";
import mysql from "mysql2/promise";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";
import session from "express-session";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax"
    }
  })
);

const PUBLIC_DIR = path.join(__dirname, "../public");

const db = await mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME
});

function isValidId(n) {
  const x = Number(n);
  return Number.isInteger(x) && x > 0;
}

app.get("/", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.get("/search", async (req, res) => {
  const q = req.query.q || "";
  const category = req.query.category || "";

  let sql = `
    SELECT id, name, short_description, category, use_case,
           platform, features, website_url,
           image_url, thumbnail_url
    FROM tools
  `;

  const where = [];
  const params = [];

  if (q) {
    where.push("(name LIKE ? OR short_description LIKE ? OR use_case LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  if (category) {
    where.push("category = ?");
    params.push(category);
  }

  if (where.length) sql += " WHERE " + where.join(" AND ");
  sql += " ORDER BY created_at DESC LIMIT 50";

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/item/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!isValidId(id)) return res.status(400).json({ error: "Invalid id." });

  try {
    const [rows] = await db.query("SELECT * FROM tools WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) return res.status(404).json({ error: "Not found." });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: "Database error." });
  }
});

app.post("/users/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ success: false, message: "Missing username or password." });

  try {
    const [rows] = await db.query(
      "SELECT id, username, email, role, first_name, last_name, password_hash FROM users WHERE username = ? LIMIT 1",
      [username]
    );

    if (!rows.length)
      return res.status(401).json({ success: false, message: "Invalid username or password." });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid)
      return res.status(401).json({ success: false, message: "Invalid username or password." });

    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name
    };

    res.json({ success: true, redirectUrl: "/login/account.html" });
  } catch {
    res.status(500).json({ success: false, message: "Server error." });
  }
});

app.post("/users/register", async (req, res) => {
  const { first_name, last_name, uname, email, psw } = req.body;

  if (!first_name || !last_name || !uname || !email || !psw)
    return res.status(400).json({ success: false, message: "Missing fields." });

  try {
    const password_hash = await bcrypt.hash(psw, 10);

    await db.query(
      `INSERT INTO users (username, email, password_hash, first_name, last_name)
       VALUES (?, ?, ?, ?, ?)`,
      [uname, email, password_hash, first_name, last_name]
    );

    res.json({ success: true });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY")
      return res.status(409).json({ success: false, message: "User already exists." });

    res.status(500).json({ success: false, message: "Database error." });
  }
});

app.get("/users/account", (req, res) => {
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in." });

  const { id, username, email, role, first_name, last_name } = req.session.user;

  res.json({ id, username, email, role, first_name, last_name });
});

app.put("/users/account", async (req, res) => {
  if (!req.session.user)
    return res.status(401).json({ message: "Not logged in." });

  const userId = req.session.user.id;
  const { first_name, last_name, email, username, new_password } = req.body;

  if (!first_name || !last_name || !email || !username)
    return res.status(400).json({ message: "Missing fields." });

  try {
    await db.query(
      `UPDATE users SET first_name=?, last_name=?, email=?, username=? WHERE id=?`,
      [first_name, last_name, email, username, userId]
    );

    if (new_password && new_password.trim()) {
      const hash = await bcrypt.hash(new_password.trim(), 10);
      await db.query("UPDATE users SET password_hash=? WHERE id=?", [hash, userId]);
    }

    req.session.user.first_name = first_name;
    req.session.user.last_name = last_name;
    req.session.user.email = email;
    req.session.user.username = username;

    res.json({ message: "Account updated." });
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.post("/users/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: "Logout failed." });
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out." });
  });
});

app.get("/users/me", (req, res) => {
  if (!req.session.user) return res.json({ loggedIn: false });

  const { id, username, email, role, first_name, last_name } = req.session.user;

  res.json({
    loggedIn: true,
    user: { id, username, email, role, first_name, last_name }
  });
});

app.post("/users/reset-password", async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword)
    return res.status(400).json({ message: "Missing required fields." });

  try {
    const [rows] = await db.query("SELECT id FROM users WHERE email=? LIMIT 1", [email]);
    if (!rows.length) return res.status(404).json({ message: "Email not found." });

    const hash = await bcrypt.hash(newPassword, 10);

    await db.query("UPDATE users SET password_hash=? WHERE id=?", [hash, rows[0].id]);

    res.json({ message: "Password updated." });
  } catch {
    res.status(500).json({ message: "Server error." });
  }
});

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== "admin")
    return res.status(403).json({ message: "Admin access required." });
  next();
}

app.get("/admin/users", requireAdmin, async (req, res) => {
  const [rows] = await db.query(
    "SELECT id, username, email, role, first_name, last_name FROM users"
  );
  res.json(rows);
});

app.get("/admin/user/:id", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const [rows] = await db.query(
    "SELECT id, username, email, role, first_name, last_name FROM users WHERE id=?",
    [id]
  );

  if (!rows.length) return res.status(404).json({ message: "User not found" });
  res.json(rows[0]);
});

app.put("/admin/user/:id", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { first_name, last_name, email, username, role, new_password } = req.body;

  if (!first_name || !last_name || !email || !username)
    return res.status(400).json({ message: "Missing fields." });

  try {
    let sql = `UPDATE users SET first_name=?, last_name=?, email=?, username=?`;
    const params = [first_name, last_name, email, username];

    if (role) {
      sql += `, role=?`;
      params.push(role);
    }

    sql += ` WHERE id=?`;
    params.push(id);

    await db.query(sql, params);

    if (new_password && new_password.trim()) {
      const hash = await bcrypt.hash(new_password.trim(), 10);
      await db.query("UPDATE users SET password_hash=? WHERE id=?", [hash, id]);
    }

    res.json({ message: "User updated." });
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.post("/tools", async (req, res) => {
  const { name, short_description, category, platform, website_url, use_case, features } = req.body;

  if (!name || !short_description || !category || !platform || !website_url) {
    return res.status(400).json({ message: "Missing fields." });
  }

  try {
    const [exists] = await db.query("SELECT id FROM tools WHERE name=? LIMIT 1", [name]);
    if (exists.length) {
      return res.status(409).json({ message: "Tool already exists." });
    }

    await db.query(
      `INSERT INTO tools (name, short_description, category, platform, website_url, use_case, features)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, short_description, category, platform, website_url, use_case, features]
    );

    res.json({ message: "Tool created." });
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.put("/tools/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!id || id <= 0) {
    return res.status(400).json({ message: "Invalid ID." });
  }

  const { name, short_description, category, platform, website_url, use_case, features } = req.body;

  try {
    const [rows] = await db.query("SELECT id FROM tools WHERE id=? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ message: "Tool not found." });
    }

    await db.query(
      `UPDATE tools
       SET name=?, short_description=?, category=?, platform=?, website_url=?, use_case=?, features=?
       WHERE id=?`,
      [name, short_description, category, platform, website_url, use_case, features, id]
    );

    res.json({ message: "Tool updated." });
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.get("/reviews/:tool_id", async (req, res) => {
  const tool_id = Number(req.params.tool_id);
  if (!tool_id) return res.status(400).json({ message: "Invalid tool id." });

  try {
    const [rows] = await db.query(
      `SELECT id, tool_id, reviewText, rating, created_at
       FROM reviews
       WHERE tool_id = ?
       ORDER BY created_at DESC`,
      [tool_id]
    );

    res.json(rows);
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.post("/reviews", async (req, res) => {
  const { tool_id, reviewText, rating } = req.body;

  if (!tool_id || !reviewText || !rating) {
    return res.status(400).json({ message: "Missing fields." });
  }

  const ratingNum = Number(rating);
  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ message: "Rating must be 1–5." });
  }

  try {
    await db.query(
      `INSERT INTO reviews (tool_id, reviewText, rating, created_at)
       VALUES (?, ?, ?, NOW())`,
      [tool_id, reviewText, ratingNum]
    );

    res.json({ message: "Review submitted." });
  } catch {
    res.status(500).json({ message: "Database error." });
  }
});

app.use(express.static(PUBLIC_DIR));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});