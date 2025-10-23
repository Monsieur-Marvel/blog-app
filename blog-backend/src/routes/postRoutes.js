import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * ✅ GET all posts (Public)
 */
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, u.name AS author_name 
       FROM posts p 
       JOIN users u ON p.user_id = u.id 
       ORDER BY p.created_at DESC`
    );
    res.status(200).json({ success: true, posts: result.rows });
  } catch (err) {
    console.error("❌ Get posts error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * 🔒 CREATE a new post (Protected)
 */
router.post("/", authMiddleware, async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content)
    return res.status(400).json({ success: false, message: "All fields required" });

  try {
    const result = await pool.query(
      "INSERT INTO posts (user_id, title, content) VALUES ($1, $2, $3) RETURNING *",
      [req.user.id, title, content]
    );

    res.status(201).json({ success: true, message: "Post created", post: result.rows[0] });
  } catch (err) {
    console.error("❌ Create post error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * 🔒 DELETE a post (Only by author)
 */
router.delete("/:id", authMiddleware, async (req, res) => {
  const postId = req.params.id;

  try {
    const post = await pool.query("SELECT * FROM posts WHERE id = $1", [postId]);

    if (post.rows.length === 0)
      return res.status(404).json({ success: false, message: "Post not found" });

    if (post.rows[0].user_id !== req.user.id)
      return res.status(403).json({ success: false, message: "Unauthorized action" });

    await pool.query("DELETE FROM posts WHERE id = $1", [postId]);

    res.status(200).json({ success: true, message: "Post deleted" });
  } catch (err) {
    console.error("❌ Delete post error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
