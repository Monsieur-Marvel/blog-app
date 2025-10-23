import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1️⃣ Check for token presence and format
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization denied. No token provided.",
      });
    }

    const token = authHeader.split(" ")[1];

    // 2️⃣ Verify token and decode payload
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3️⃣ Attach user info to request (e.g., req.user.id)
    req.user = {
      id: decoded.id,
      email: decoded.email || null,
    };

    // 4️⃣ Continue to next middleware/route
    next();
  } catch (err) {
    console.error("🔒 AuthMiddleware error:", err.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please log in again.",
    });
  }
};

export default authMiddleware;
