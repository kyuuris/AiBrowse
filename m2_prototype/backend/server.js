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
  database: process.env.DB_NAME,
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
  if (where.length) {
    sql += " WHERE " + where.join(" AND ");
  }
  sql += " ORDER BY created_at DESC LIMIT 50";

  try {
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error." });
  }
});

app.get("/item/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!isValidId(id)) {
    return res.status(400).json({ error: "Invalid id." });
  }

  try {
    const [rows] = await db.query("SELECT * FROM tools WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ error: "Not found." });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error." });
  }
});


// LOGIN
app.post("/users/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Missing username or password." });
  }

  try {
    const [rows] = await db.query(
      "SELECT id, username, email, role, first_name, last_name, password_hash FROM users WHERE username = ? LIMIT 1",
      [username]
    );

    if (!rows.length) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid username or password." });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid username or password." });
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      first_name: user.first_name,
      last_name: user.last_name
    };
    console.log("session after login:", req.session.id, req.session.user);

    res.json({
      success: true,
      redirectUrl: "/login/account.html",
    });
  } catch (err) {
    console.error("Login error:", err);
    res
      .status(500)
      .json({ success: false, message: "Something went wrong." });
  }
});

// REGISTER
app.post("/users/register", async (req, res) => {
  const { first_name, last_name, uname, email, psw } = req.body;

  if (!first_name || !last_name || !uname || !email || !psw) {
    return res.status(400).json({ success: false, message: "Missing fields." });
  }

  try {
    const password_hash = await bcrypt.hash(psw, 10);

    const [result] = await db.query(
      `INSERT INTO users (username, email, password_hash, first_name, last_name)
       VALUES (?, ?, ?, ?, ?)`,
      [uname, email, password_hash, first_name, last_name]
    );

    res.json({ success: true, message: "Registration successful." });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "User already exists." });
    }
    console.error(err);
    res.status(500).json({ success: false, message: "Database error." });
  }
});

// CURRENT USER
app.get("/users/account", (req, res) => {
  console.log("session in /users/account", req.session.id, req.session.user);
  if (!req.session.user) {
    return res.status(401).json({ message: "Not logged in." });
  }
  const { username, email, role, first_name, last_name } = req.session.user;
  res.json({ username, email, role, first_name, last_name });
});

// UPDATE USER INFO
app.put("/users/account", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Not logged in." });
  }

  const userId = req.session.user.id;
  const { first_name, last_name, email, username } = req.body || {};

  if (!first_name || !last_name || !email || !username) {
    return res.status(400).json({ message: "All fields are required." });
  }

  try {
    const [result] = await db.query(
      `UPDATE users
       SET first_name = ?, last_name = ?, email = ?, username = ?
       WHERE id = ?`,
      [first_name.trim(), last_name.trim(), email.trim(), username.trim(), userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    req.session.user.first_name = first_name.trim();
    req.session.user.last_name = last_name.trim();
    req.session.user.email = email.trim();
    req.session.user.username = username.trim();

    res.json({ success: true, message: "Account updated." });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Email or username already in use." });
    }
    console.error("Account update error:", err);
    res.status(500).json({ message: "Database error." });
  }
});


// LOGOUT
app.post("/users/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.status(500).json({ message: "Logout failed." });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out." });
  });
});


// WHO AM I
app.get("/users/me", (req, res) => {
  if (!req.session.user) {
    return res.json({ loggedIn: false });
  }
  const { id, username, email, role, first_name, last_name } = req.session.user;
  res.json({
    loggedIn: true,
    user: { id, username, email, role, first_name, last_name }
  });
});


// ⭐⭐⭐ NEW CHANGE PASSWORD ROUTE ⭐⭐⭐
app.put("/users/change-password", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Not logged in." });
  }

  const userId = req.session.user.id;
  const { newPassword } = req.body || {};

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: "Password too short." });
  }

  try {
    const hash = await bcrypt.hash(newPassword, 10);

    const [result] = await db.query(
      "UPDATE users SET password_hash = ? WHERE id = ?",
      [hash, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({ success: true, message: "Password updated." });
  } catch (err) {
    console.error("Password update error:", err);
    res.status(500).json({ message: "Database error." });
  }
});


// TOOL DETAILS
app.get("/tools/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!isValidId(id)) {
    return res.status(400).json({ error: "Invalid id." });
  }
  try {
    const [rows] = await db.query("SELECT * FROM tools WHERE id = ? LIMIT 1", [id]);
    if (!rows.length) {
      return res.status(404).json({ error: "Not found." });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error." });
  }
});

// CREATE TOOL
app.post("/tools", async (req, res) => {
  const {
    name,
    short_description,
    category,
    use_case,
    platform,
    features,
    website_url,
  } = req.body || {};

  if (!name || !website_url) {
    return res.status(400).json({ message: "name and website_url required." });
  }

  try {
    const [r] = await db.query(
      `INSERT INTO tools
       (name, short_description, category, use_case, platform, features, website_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        short_description || null,
        category || "academic_assistance",
        use_case || null,
        platform || "web",
        features || null,
        website_url,
      ]
    );
    res.status(201).json({ message: "Tool added.", id: r.insertId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Tool with this name or website exists." });
    }
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

// UPDATE TOOL
app.put("/tools/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid id." });
  }

  const {
    name,
    short_description,
    category,
    use_case,
    platform,
    features,
    website_url,
    thumbnail_url,
  } = req.body || {};

  if (!name || !website_url) {
    return res.status(400).json({ message: "name and website_url required." });
  }

  try {
    const [r] = await db.query(
      `UPDATE tools SET
         name=?, short_description=?, category=?, use_case=?, platform=?, features=?,
         website_url=?, thumbnail_url=?
       WHERE id=?`,
      [
        name,
        short_description || null,
        category || "academic_assistance",
        use_case || null,
        platform || "web",
        features || null,
        website_url,
        thumbnail_url || null,
        id,
      ]
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Not found." });
    }
    res.json({ message: "Tool updated." });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "Tool with this name or website exists." });
    }
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

// REVIEWS
app.post("/reviews", async (req, res) => {
  const { tool_id, reviewText, rating } = req.body || {};
  const toolIdNum = Number(tool_id);
  const ratingNum = Number(rating);

  if (
    !isValidId(toolIdNum) ||
    !reviewText ||
    !Number.isInteger(ratingNum) ||
    ratingNum < 1 ||
    ratingNum > 5
  ) {
    return res.status(400).json({ message: "Invalid input." });
  }

  try {
    await db.query(
      "INSERT INTO reviews (tool_id, reviewText, rating) VALUES (?, ?, ?)",
      [toolIdNum, reviewText.trim(), ratingNum]
    );
    res.status(201).json({ message: "Review added." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

app.get("/reviews/:toolId", async (req, res) => {
  const toolId = Number(req.params.toolId);
  if (!isValidId(toolId)) {
    return res.status(400).json({ message: "Invalid id." });
  }
  try {
    const [rows] = await db.query(
      "SELECT * FROM reviews WHERE tool_id = ?",
      [toolId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

app.use(express.static(PUBLIC_DIR));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});