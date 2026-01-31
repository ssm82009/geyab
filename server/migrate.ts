import sqlite3 from 'sqlite3';
import { createClient } from '@libsql/client';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const localDbPath = path.join(__dirname, 'geyab.sqlite');
const localDb = new sqlite3.Database(localDbPath);

const turso = createClient({
    url: process.env.TURSO_URL!,
    authToken: process.env.TURSO_TOKEN!,
});

async function migrate() {
    console.log('Starting migration v3...');
    console.log('URL:', process.env.TURSO_URL);

    try {
        // 1. Create tables
        console.log('Creating tables...');
        await turso.execute(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            role TEXT DEFAULT 'user',
            subscription_expiry TEXT,
            is_active INTEGER DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )`);

        await turso.execute(`CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            name TEXT,
            nid TEXT,
            unexcused INTEGER,
            excused INTEGER,
            category TEXT,
            sheet_name TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);
        console.log('Tables ready.');

        // 2. Load Users
        console.log('Loading local users...');
        const users = await new Promise<any[]>((resolve, reject) => {
            localDb.all('SELECT * FROM users', (err, rows) => err ? reject(err) : resolve(rows));
        });
        console.log(`Found ${users.length} users.`);

        for (const user of users) {
            await turso.execute({
                sql: 'INSERT OR IGNORE INTO users (id, username, password, role, subscription_expiry, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                args: [user.id, user.username, user.password, user.role, user.subscription_expiry, user.is_active, user.created_at]
            });
        }
        console.log('Users sync done.');

        // 3. Load Students
        console.log('Loading local students...');
        const students = await new Promise<any[]>((resolve, reject) => {
            localDb.all('SELECT * FROM students', (err, rows) => err ? reject(err) : resolve(rows));
        });
        console.log(`Found ${students.length} students.`);

        if (students.length > 0) {
            const batchSize = 50;
            for (let i = 0; i < students.length; i += batchSize) {
                const batch = students.slice(i, i + batchSize);
                const statements = batch.map(s => ({
                    sql: 'INSERT OR IGNORE INTO students (id, user_id, name, nid, unexcused, excused, category, sheet_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    args: [s.id, s.user_id, s.name, s.nid, s.unexcused, s.excused, s.category, s.sheet_name]
                }));
                await turso.batch(statements, "write");
                console.log(`Migrated students batch ${i / batchSize + 1}`);
            }
        }

        console.log('Migration Successfully Finished!');
    } catch (err) {
        console.error('Migration failed:', err);
    } finally {
        process.exit(0);
    }
}

migrate();
