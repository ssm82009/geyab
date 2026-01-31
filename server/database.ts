import { createClient } from '@libsql/client';
import dotenv from 'dotenv';

dotenv.config();

const client = createClient({
    url: process.env.TURSO_URL || 'libsql://geyab-ssm82009.aws-eu-west-1.turso.io',
    authToken: process.env.TURSO_TOKEN || '',
});

// A wrapper to mimic sqlite3's callback-based API to minimize changes in index.ts
const db = {
    get: (sql: string, params: any[] | any, callback?: (err: any, row: any) => void) => {
        let args = params;
        let cb = callback;
        if (typeof params === 'function') {
            cb = params;
            args = [];
        }
        client.execute({ sql, args: args || [] })
            .then(res => cb?.(null, res.rows[0]))
            .catch(err => cb?.(err, null));
    },
    // Fixed: strict type for rows as any[], and ensure we pass [] instead of null
    all: (sql: string, params: any[] | any, callback?: (err: any, rows: any[]) => void) => {
        let args = params;
        let cb = callback;
        if (typeof params === 'function') {
            cb = params;
            args = [];
        }
        client.execute({ sql, args: args || [] })
            .then(res => cb?.(null, res.rows || []))
            .catch(err => cb?.(err, []));
    },
    run: function (sql: string, params?: any[] | any, callback?: (err: any) => void) {
        let args = params;
        let cb = callback;

        if (typeof params === 'function') {
            cb = params;
            args = [];
        } else if (params === undefined) {
            args = [];
        }

        client.execute({ sql, args: args || [] })
            .then(res => {
                const context = { lastID: Number(res.lastInsertRowid) };
                if (cb) (cb as any).call(context, null);
            })
            .catch(err => {
                if (cb) cb(err);
            });
    },
    serialize: (fn: () => void) => {
        fn();
    },
    prepare: (sql: string) => {
        return {
            run: function (this: any, ...args: any[]) {
                const callback = typeof args[args.length - 1] === 'function' ? args.pop() : undefined;
                db.run(sql, args, callback);
            },
            finalize: () => { }
        };
    }
};

console.log('Connected to Turso Database.');

export default db;
