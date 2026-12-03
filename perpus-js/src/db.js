const mysql = require('mysql2/promise');

let pool;

async function getPool() {
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'db_perpustakaan',
            charset: 'utf8mb4',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
        });
    }
    return pool;
}

async function query(sql, params = []) {
    const pool = await getPool();
    const [rows] = await pool.execute(sql, params);
    return rows;
}

module.exports = { query, getPool };