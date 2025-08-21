const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
require('dotenv').config();
const app = express();
app.use(express.json());
app.use(cors());

const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

const JWT_SECRET = process.env.JWT_SECRET;

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.sendStatus(401);

  let db;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    db = await pool.getConnection();
    const [rows] = await db.execute(
      `SELECT r.role_name FROM tbl_user_roles ur
       JOIN tbl_roles r ON r.id = ur.role_id
       WHERE ur.user_id = ?`,
      [decoded.userId]
    );
    
    if (rows.length === 0) {
        return res.status(403).json({ error: "User role not found" });
    }

    req.user = {
        ...decoded,
        roles: rows.map((r) => r.role_name)
    };
    next();
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  } finally {
      if (db) db.release();
  }
};

const roleCheck = (roleName) => (req, res, next) => {
    if (!req.user || !req.user.roles.includes(roleName)) {
        return res.status(403).json({ error: "Access denied. Insufficient permissions." });
    }
    next();
};


app.post("/register", async (req, res) => {
  const { name, email, password, address } = req.body;
  // Validation
  if (!name || !email || !password || !address)
    return res.status(400).json({ error: "All fields are required." });
  if (name.length < 20 || name.length > 60)
    return res.status(400).json({ error: "Name must be between 20 and 60 characters." });
  if (address.length > 400)
    return res.status(400).json({ error: "Address cannot exceed 400 characters." });
  if (
    !/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/.test(password)
  )
    return res.status(400).json({ error: "Password must be 8-16 characters, with at least one uppercase letter and one special character." });
  if (!/^\S+@\S+\.\S+$/.test(email))
    return res.status(400).json({ error: "Invalid email format." });

  let db;
  try {
    db = await pool.getConnection();
    const [dup] = await db.execute("SELECT id FROM tbl_users WHERE email = ?", [email]);
    if (dup.length) return res.status(409).json({ error: "An account with this email already exists." });
    
    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      "INSERT INTO tbl_users (name, email, password, address) VALUES (?,?,?,?)",
      [name, email, hash, address]
    );

    const [role] = await db.execute("SELECT id FROM tbl_roles WHERE role_name = ?", ["Normal User"]);
    if (role.length === 0) throw new Error("Default role not found");

    await db.execute("INSERT INTO tbl_user_roles (user_id, role_id) VALUES (?,?)", [
      result.insertId,
      role[0].id,
    ]);
    res.status(201).json({ success: true, message: "User registered successfully." });
  } catch (err) {
    console.error("Registration Error:", err);
    res.status(500).json({ error: "Database error during registration." });
  } finally {
      if (db) db.release();
  }
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  let db;
  try {
    db = await pool.getConnection();
    const [users] = await db.execute("SELECT u.*, r.role_name FROM tbl_users u JOIN tbl_user_roles ur ON u.id = ur.user_id JOIN tbl_roles r ON ur.role_id = r.id WHERE u.email = ?", [email]);
    if (!users.length) return res.status(401).json({ error: "Invalid credentials." });
    
    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: "Invalid credentials." });

    const token = jwt.sign(
      { userId: user.id, name: user.name, email: user.email, role: user.role_name },
      JWT_SECRET,
      { expiresIn: "12h" }
    );
    res.json({ token, role: user.role_name });
  } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Server error during login." });
  } finally {
      if (db) db.release();
  }
});

app.put('/user/password', authenticateToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId;

    if (!/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/.test(newPassword)) {
        return res.status(400).json({ error: "New password does not meet complexity requirements." });
    }

    let db;
    try {
        db = await pool.getConnection();
        const [users] = await db.execute('SELECT password FROM tbl_users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        const user = users[0];

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Incorrect current password.' });
        }

        const newHash = await bcrypt.hash(newPassword, 10);
        await db.execute('UPDATE tbl_users SET password = ? WHERE id = ?', [newHash, userId]);

        res.json({ success: true, message: 'Password updated successfully.' });
    } catch (error) {
        console.error('Password update error:', error);
        res.status(500).json({ error: 'Server error while updating password.' });
    } finally {
        if (db) db.release();
    }
});


app.post('/forgot-password', async (req, res) => {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
        return res.status(400).json({ error: "Email and new password are required." });
    }
    if (!/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/.test(newPassword)) {
        return res.status(400).json({ error: "New password does not meet complexity requirements." });
    }

    let db;
    try {
        db = await pool.getConnection();
        const [users] = await db.execute('SELECT id FROM tbl_users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'User with this email not found.' });
        }

        const newHash = await bcrypt.hash(newPassword, 10);
        await db.execute('UPDATE tbl_users SET password = ? WHERE email = ?', [newHash, email]);

        res.json({ success: true, message: 'Password has been reset successfully.' });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({ error: 'Server error while resetting password.' });
    } finally {
        if (db) db.release();
    }
});

app.get("/stores", authenticateToken, async (req, res) => {
    const { search = '', sortBy = 'name', order = 'asc' } = req.query;
    const userId = req.user.userId;
    let db;
    try {
        db = await pool.getConnection();
        const query = `
            SELECT 
                s.id, s.name, s.address, s.email,
                AVG(r.rating) as overallRating,
                (SELECT rating FROM tbl_ratings WHERE user_id = ? AND store_id = s.id) as userRating
            FROM tbl_stores s
            LEFT JOIN tbl_ratings r ON s.id = r.store_id
            WHERE s.name LIKE ? OR s.address LIKE ?
            GROUP BY s.id
            ORDER BY ${sortBy} ${order}
        `;
        const [stores] = await db.execute(query, [userId, `%${search}%`, `%${search}%`]);
        res.json({ stores });
    } catch(err) {
        console.error("Fetch stores error:", err);
        res.status(500).json({ error: "Failed to fetch stores." });
    } finally {
        if (db) db.release();
    }
});


app.post("/ratings", authenticateToken, roleCheck("Normal User"), async (req, res) => {
  const { store_id, rating } = req.body;
  if (!store_id || rating < 1 || rating > 5)
    return res.status(400).json({ error: "Invalid rating data." });
  
  let db;
  try {
    db = await pool.getConnection();
    const [rows] = await db.execute(
      "SELECT id FROM tbl_ratings WHERE user_id = ? AND store_id = ?",
      [req.user.userId, store_id]
    );
    if (rows.length) {
      await db.execute(
        "UPDATE tbl_ratings SET rating = ?, updated_at = NOW() WHERE id = ?",
        [rating, rows[0].id]
      );
    } else {
      await db.execute(
        "INSERT INTO tbl_ratings (user_id, store_id, rating) VALUES (?,?,?)",
        [req.user.userId, store_id, rating]
      );
    }
    res.json({ success: true, message: "Rating submitted." });
  } catch (err) {
      console.error("Rating submission error:", err);
      res.status(500).json({ error: "Database error during rating submission." });
  } finally {
      if (db) db.release();
  }
});

app.get('/admin/dashboard', authenticateToken, roleCheck('System Administrator'), async (req, res) => {
    let db;
    try {
        db = await pool.getConnection();
        const [[{ userCount }]] = await db.execute('SELECT COUNT(*) as userCount FROM tbl_users');
        const [[{ storeCount }]] = await db.execute('SELECT COUNT(*) as storeCount FROM tbl_stores');
        const [[{ ratingCount }]] = await db.execute('SELECT COUNT(*) as ratingCount FROM tbl_ratings');
        res.json({ userCount, storeCount, ratingCount });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch dashboard data.' });
    } finally {
        if (db) db.release();
    }
});

app.post("/admin/stores", authenticateToken, roleCheck("System Administrator"), async (req, res) => {
  const { name, address, email, owner_id } = req.body;
  if (!name || !address || !email)
    return res.status(400).json({ error: "Name, address, and email are required." });
  
  let db;
  try {
    db = await pool.getConnection();
    await db.execute(
      "INSERT INTO tbl_stores (name, address, owner_id, email) VALUES (?,?,?,?)",
      [name, address, owner_id || null, email]
    );
    res.status(201).json({ success: true, message: "Store added successfully." });
  } catch(err) {
      console.error("Admin add store error:", err);
      res.status(500).json({ error: "Failed to add store." });
  } finally {
      if (db) db.release();
  }
});

app.get('/owner/dashboard', authenticateToken, roleCheck('Store Owner'), async (req, res) => {
    const ownerId = req.user.userId;
    let db;
    try {
        db = await pool.getConnection();
        const [stores] = await db.execute('SELECT id FROM tbl_stores WHERE owner_id = ?', [ownerId]);
        if (stores.length === 0) {
            return res.status(404).json({ error: "No store found for this owner." });
        }
        const storeId = stores[0].id;

        const [[{ averageRating }]] = await db.execute('SELECT AVG(rating) as averageRating FROM tbl_ratings WHERE store_id = ?', [storeId]);
        
        const [ratings] = await db.execute('SELECT u.name, u.email, r.rating, r.updated_at FROM tbl_ratings r JOIN tbl_users u ON r.user_id = u.id WHERE r.store_id = ?', [storeId]);

        res.json({ averageRating: averageRating || 0, ratings });
    } catch (error) {
        console.error("Store owner dashboard error:", error);
        res.status(500).json({ error: 'Failed to fetch store owner dashboard data.' });
    } finally {
        if (db) db.release();
    }
});


const PORT = process.env.PORT || 8081;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
