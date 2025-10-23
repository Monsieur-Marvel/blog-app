import express from "express";
import pool from "../config/db.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * ✅ Get comments for a specific post (Public)
 */
router.get("/:postId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.name AS commenter_name 
       FROM comments c 
       JOIN users u ON c.user_id = u.id 
       WHERE c.post_id = $1 
       ORDER BY c.created_at DESC`,
      [req.params.postId]
    );
    res.status(200).json({ success: true, comments: result.rows });
  } catch (err) {
    console.error("❌ Get comments error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * 🔒 Add a comment (Protected)
 */
router.post("/:postId", authMiddleware, async (req, res) => {
  const { content } = req.body;
  const { postId } = req.params;

  if (!content)
    return res.status(400).json({ success: false, message: "Comment cannot be empty" });

  try {
    const result = await pool.query(
      "INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3) RETURNING *",
      [postId, req.user.id, content]
    );

    res.status(201).json({ success: true, message: "Comment added", comment: result.rows[0] });
  } catch (err) {
    console.error("❌ Add comment error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * 🔒 Delete comment (Only by comment owner)
 */
router.delete("/:id", authMiddleware, async (req, res) => {
  const commentId = req.params.id;

  try {
    const comment = await pool.query("SELECT * FROM comments WHERE id = $1", [commentId]);

    if (comment.rows.length === 0)
      return res.status(404).json({ success: false, message: "Comment not found" });

    if (comment.rows[0].user_id !== req.user.id)
      return res.status(403).json({ success: false, message: "Unauthorized action" });

    await pool.query("DELETE FROM comments WHERE id = $1", [commentId]);

    res.status(200).json({ success: true, message: "Comment deleted" });
  } catch (err) {
    console.error("❌ Delete comment error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
