import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from './database';
import { authenticateToken, requireAdmin, SECRET_KEY, AuthRequest } from './middleware';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;

// --- Auth Routes ---

const PAYTABS_PROFILE_ID = 97387; // From documentation image
const PAYTABS_SERVER_KEY = "YOUR_SERVER_KEY_HERE"; // User needs to provide this
const PAYTABS_URL = "https://secure.paytabs.sa/payment/request";

import axios from 'axios';

app.post('/api/payment/request', authenticateToken, async (req, res) => {
    const userId = (req as any).user.id;
    const { amount = 500, description = "Yearly Subscription" } = req.body;

    const cartId = `order_${userId}_${Date.now()}`;
    // In a real app, you would probably save this order in a "orders" table first with status "pending"

    const payload = {
        profile_id: PAYTABS_PROFILE_ID,
        tran_type: "sale",
        tran_class: "ecom",
        cart_description: description,
        cart_id: cartId,
        cart_currency: "SAR",
        cart_amount: amount,
        callback: "http://localhost:3001/api/payment/callback", // Backend callback
        return: "http://localhost:5173/subscription?status=success" // Frontend return
    };

    try {
        const response = await axios.post(PAYTABS_URL, payload, {
            headers: {
                'Authorization': PAYTABS_SERVER_KEY,
                'Content-Type': 'application/json'
            }
        });

        // PayTabs returns a redirect_url
        res.json(response.data);
    } catch (error: any) {
        console.error("PayTabs Error:", error.response?.data || error.message);
        res.status(500).json({
            error: "Payment initiation failed",
            details: error.response?.data || error.message
        });
    }
});

app.post('/api/payment/callback', async (req, res) => {
    // PayTabs sends transaction details here
    const { respStatus, cartId, tranRef } = req.body;
    console.log("Payment Callback:", req.body);

    if (respStatus === 'A') { // A = Authorized/Successful
        // Extract userId from cartId "order_{userId}_{timestamp}"
        const parts = cartId.split('_');
        const userId = parts[1];

        if (userId) {
            // Extend subscription by 1 year
            db.get("SELECT subscription_expiry FROM users WHERE id = ?", [userId], (err, row: any) => {
                if (err || !row) return;

                let currentExpiry = new Date(row.subscription_expiry);
                if (currentExpiry < new Date()) currentExpiry = new Date();

                currentExpiry.setFullYear(currentExpiry.getFullYear() + 1);
                const newExpiryStr = currentExpiry.toISOString().split('T')[0];

                db.run("UPDATE users SET subscription_expiry = ? WHERE id = ?", [newExpiryStr, userId], (err) => {
                    if (err) console.error("Failed to update subscription", err);
                    else console.log(`Subscription updated for User ${userId}`);
                });
            });
        }
    }

    // Must return 200 OK to PayTabs
    res.status(200).send('OK');
});


app.post('/api/login', (req, res) => {
    console.log("Login attempt:", req.body.username);
    const { username, password } = req.body;
    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user: any) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ message: "User not found" });

        if (/* Check subscription */ user.role !== 'super_admin') {
            const now = new Date();
            const expiry = new Date(user.subscription_expiry);
            if (now > expiry) {
                // We no longer block here, frontend handles grace period.
                // But we can check if it's WAY past grace period if we wanted to enforce it here.
                // The requirement says: "Specify a 7 day period ... OR account benefits stopped".
                // This implies they can still login to pay. So we allow login.
            }
        }

        if (user.is_active === 0) {
            return res.status(403).json({ message: "Your account has been deactivated by the administrator." });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ message: "Invalid password" });

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '24h' });
        res.json({ token, role: user.role, username: user.username });
    });
});

// --- Super Admin Routes ---

// Get all users (Tenants)
app.get('/api/users', authenticateToken, requireAdmin, (req, res) => {
    db.all("SELECT id, username, role, subscription_expiry, is_active, created_at FROM users WHERE role != 'super_admin'", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Update User Status (Stop/Activate)
app.put('/api/users/:id/status', authenticateToken, requireAdmin, (req, res) => {
    const userId = req.params.id;
    const { is_active } = req.body; // 1 or 0

    db.run("UPDATE users SET is_active = ? WHERE id = ?", [is_active, userId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: `User status updated to ${is_active}` });
    });
});

// Public Registration
app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Username and password required" });

    const hashedPassword = await bcrypt.hash(password, 10);

    // Default 1 year subscription for new self-registered users
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    const expiryStr = expiryDate.toISOString().split('T')[0];

    db.run("INSERT INTO users (username, password, role, subscription_expiry, is_active) VALUES (?, ?, ?, ?, 1)",
        [username, hashedPassword, 'user', expiryStr],
        function (this: any, err: any) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ message: "Username already exists" });
                }
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, username, subscription_expiry: expiryStr, message: "Registration successful" });
        }
    );
});

// Update Subscription
app.put('/api/users/:id/renew', authenticateToken, requireAdmin, (req, res) => {
    const { months } = req.body; // Add months
    const userId = req.params.id;

    db.get("SELECT subscription_expiry FROM users WHERE id = ?", [userId], (err, row: any) => {
        if (err || !row) return res.status(404).json({ message: "User not found" });

        let currentExpiry = new Date(row.subscription_expiry);
        if (currentExpiry < new Date()) currentExpiry = new Date(); // If expired, start from now

        currentExpiry.setMonth(currentExpiry.getMonth() + months);
        const newExpiryStr = currentExpiry.toISOString().split('T')[0];

        db.run("UPDATE users SET subscription_expiry = ? WHERE id = ?", [newExpiryStr, userId], (err) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Subscription renewed", new_expiry: newExpiryStr });
        });
    });
});

// Delete User
app.delete('/api/users/:id', authenticateToken, requireAdmin, (req, res) => {
    const userId = req.params.id;
    db.run("DELETE FROM users WHERE id = ?", [userId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        db.run("DELETE FROM students WHERE user_id = ?", [userId]); // Cleanup data
        res.json({ message: "User deleted" });
    });
});


// --- Student Routes (Tenant Scope) ---

// Get Students (Scoped to Tenant)
app.get('/api/students', authenticateToken, (req: AuthRequest, res) => {
    const userId = req.user.id;
    db.all("SELECT * FROM students WHERE user_id = ? ORDER BY unexcused DESC", [userId], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Replace / Insert Students (Bulk) - Logic ported from db.ts
// Ideally we should process this better, but for now we'll do a simple "Delete All & Insert" OR "Upsert"
// "Upsert" is complex with SQLite without good support. We will assume the client sends the FULL list to "sync" or specific additions.
// The current frontend code does `insertStudents` which accumulates.
// We will create a robust bulk-upsert endpoint.
app.post('/api/students/sync', authenticateToken, (req: AuthRequest, res) => {
    const userId = req.user.id;
    const students = req.body.students; // Array of students

    if (!Array.isArray(students)) return res.status(400).json({ message: "Invalid data" });

    db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        const stmt = db.prepare("INSERT INTO students (user_id, name, nid, unexcused, excused, category, sheet_name) VALUES (?, ?, ?, ?, ?, ?, ?)");

        // This is a simplified "Add" logic.
        // Doing full "Merge" logic server-side like the client did is better.
        // For simplicity: We will rely on the client assuming it's sending *new* rows from Excel.
        // If the user wants to "Update", we need to check existence.
        // Let's implement a basic check.

        let addedCount = 0;
        let updatedCount = 0;

        // Better approach for SQLite:
        // We can't easily do the complex memory-map matching in one go without loading data.
        // Since we are server-side, it's okay to do queries or load user's students.

        db.all("SELECT id, name, nid, unexcused FROM students WHERE user_id = ?", [userId], (err, existingRows: any[]) => {
            if (err) {
                db.run("ROLLBACK");
                return res.status(500).json({ error: err.message });
            }

            const byNid = new Map();
            const byName = new Map();
            existingRows.forEach(r => {
                if (r.nid) byNid.set(r.nid.trim(), r);
                if (r.name) byName.set(r.name.trim(), r);
            });

            students.forEach((s: any) => {
                let match = null;
                if (s.nid && byNid.has(s.nid.trim())) match = byNid.get(s.nid.trim());
                else if (s.name && byName.has(s.name.trim())) match = byName.get(s.name.trim());

                if (match) {
                    // Update
                    const newUnexcused = (match.unexcused || 0) + (s.unexcused || 0);
                    const newExcused = (match.excused || 0) + (s.excused || 0); // Assuming we track excused
                    // Recalculate category? The client sends category, but we should probably calc it. // Keep simple.

                    db.run("UPDATE students SET unexcused = ?, excused = ?, category = ?, sheet_name = ?, nid = COALESCE(nid, ?) WHERE id = ?",
                        [newUnexcused, newExcused, s.category, s.sheet, s.nid, match.id]);
                    updatedCount++;
                } else {
                    stmt.run(userId, s.name, s.nid, s.unexcused, s.excused, s.category, s.sheet);
                    addedCount++;
                }
            });

            stmt.finalize();
            db.run("COMMIT", () => {
                res.json({ message: "Sync complete", added: addedCount, updated: updatedCount });
            });
        });
    });
});

app.delete('/api/students', authenticateToken, (req: AuthRequest, res) => {
    const userId = req.user.id;
    db.run("DELETE FROM students WHERE user_id = ?", [userId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "All students deleted" });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
