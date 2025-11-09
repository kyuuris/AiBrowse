import express from "express";
import mysql from "mysql2/promise";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";
import { error } from "console";

// setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// app
const app = express();

// parse json body
app.use(express.json());

// serve files from ../public
const PUBLIC_DIR = path.join(__dirname, "../public");
app.use(express.static(PUBLIC_DIR));

// database connection
const db = await mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

// root route → serve index.html
app.get("/", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

// search route
app.get("/search", async (req, res) => {
  const search = req.query.q || "";
  const category = req.query.category || "";

  let sql = `
    SELECT id, name, short_description, category, use_case,
          pricing, platform, features, website_url,
          image_url, thumbnail_url
    FROM tools
  `;
  const where = [];
  const params = [];

  if (search) {
    where.push("(name LIKE ? OR short_description LIKE ? OR use_case LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (category) {
    where.push("category = ?");
    params.push(category);
  }
  if (where.length) sql += " WHERE " + where.join(" AND ");
  sql += " ORDER BY created_at DESC LIMIT 50";

  const [rows] = await db.query(sql, params);
  res.json(rows);
});

// item details route
app.get("/item/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "bad id" });

  const [rows] = await db.query(
    `SELECT id, name, short_description, category, use_case,
            pricing, platform, features, website_url,
            image_url, thumbnail_url, created_at
     FROM tools
     WHERE id = ? LIMIT 1`,
    [id]
  );
  res.json(rows[0]);
});

// user authentication route
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: "Invalid input" });
  }

  const [rows] = await db.query(
    "SELECT id, password_hash FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  const user = rows[0];
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  res.json({ ok: true, userId: user.id });
});

// forgot password route
app.post("/users/forgot-password", async (req, res) => {
  const { email } = req.body || {};

  if (!email) {
    return res.status(400).json({ message: "Email is required." });
  }

  
  // Send email to user with link to reset


  res.json({ message: "If an account with that email exists, a password reset link has been sent." });
});

// start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));



// AI Tool Listings
app.post('/listings', async (req, res) => {
  const { name, category, description, website } = req.body;
  try {
    // check for duplicate name or URL
    const [dupes] = await db.query(
      'SELECT * FROM listings WHERE name = ? OR website = ?',
      [name, website]
    );
    if (dupes.length > 0) {
      // print duplicate listing to console
      console.log(dupes);
      throw error("Listing already exists");
    }

    await db.query(
      'INSERT INTO listings (name, category, description, website) VALUES (?, ?, ?, ?)',
      [name, category, description, website]
    );
    res.json({ message: 'Listing saved successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Database error creating listing.' });
  }
});

app.get('/listings/:id', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM listings WHERE id=?', [req.params.id]);
  if (!rows.length) return res.status(404).json({ message: 'Listing not found.' });
  res.json(rows[0]);
});

app.put('/listings/:id', async (req, res) => {
  const { name, category, description, website } = req.body;
  try {
    await db.query(
      'UPDATE listings SET name=?, category=?, description=?, website=? WHERE id=?',
      [name, category, description, website, req.params.id]
    );
    res.json({ message: 'Listing updated successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Database error updating listing.' });
  }
});

// Reviews
app.post('/reviews', async (req, res) => {
  const { reviewText, rating } = req.body;
  try {
    await db.query(
      'INSERT INTO reviews (reviewText, rating) VALUES (?, ?)',
      [reviewText, rating]
    );
    res.json({ message: 'Review submitted successfully!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Database error adding review.' });
  }
});

app.get('/reviews/:toolId', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM reviews WHERE tool_id=?', [req.params.toolId]);
  res.json(rows);
});
