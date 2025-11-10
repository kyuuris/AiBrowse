import express from "express";
import mysql from "mysql2/promise";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";

// setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// app setup
const app = express();
app.use(express.json());

// static folder
const PUBLIC_DIR = path.join(__dirname, "../public");
app.use(express.static(PUBLIC_DIR));

// database
const db = await mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// helper to check valid positive int
function isValidId(n) {
  const x = Number(n);
  return Number.isInteger(x) && x > 0;
}

// home
app.get("/", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

// search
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

// single item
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

// login
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Invalid input." });
  }

  try {
    const [rows] = await db.query(
      "SELECT id, password_hash FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    res.json({ ok: true, userId: user.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error." });
  }
});

// forgot password
app.post("/users/forgot-password", async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email required." });
  }

  // send reset email here
  res.json({ message: "If account exists, reset link sent." });
});

// tool details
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

// create tool
app.post("/tools", async (req, res) => {
  const {
    name,
    short_description,
    category,
    use_case,
    platform,
    features,
    website_url,
    image_url,
    thumbnail_url,
  } = req.body || {};

  if (!name || !website_url) {
    return res.status(400).json({ message: "name and website_url required." });
  }

  try {
    const [r] = await db.query(
      `INSERT INTO tools
       (name, short_description, category, use_case, platform, features, website_url, image_url, thumbnail_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        short_description || null,
        category || "academic_assistance",
        use_case || null,
        platform || "web",
        features || null,
        website_url,
        image_url || null,
        thumbnail_url || null,
      ]
    );
    res.status(201).json({ message: "Tool added.", id: r.insertId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Tool with this name or website exists." });
    }
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

// update tool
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
    image_url,
    thumbnail_url,
  } = req.body || {};

  if (!name || !website_url) {
    return res.status(400).json({ message: "name and website_url required." });
  }

  try {
    const [r] = await db.query(
      `UPDATE tools SET
         name=?, short_description=?, category=?, use_case=?, platform=?, features=?,
         website_url=?, image_url=?, thumbnail_url=?
       WHERE id=?`,
      [
        name,
        short_description || null,
        category || "academic_assistance",
        use_case || null,
        platform || "web",
        features || null,
        website_url,
        image_url || null,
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
      return res.status(409).json({ message: "Tool with this name or website exists." });
    }
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

// reviews
app.post("/reviews", async (req, res) => {
  const { tool_id, reviewText, rating } = req.body || {};
  const toolIdNum = Number(tool_id);
  const ratingNum = Number(rating);

  if (!isValidId(toolIdNum) || !reviewText || !Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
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
    const [rows] = await db.query("SELECT * FROM reviews WHERE tool_id = ?", [toolId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Database error." });
  }
});

// start
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});