import express from "express";
import mysql from "mysql2/promise";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";

// setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// app
const app = express();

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
           pricing, platform, features, website_url, image_url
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

// start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));