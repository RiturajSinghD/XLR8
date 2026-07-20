import pkg from "pg";

const { Pool } = pkg;

export const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
    max: Number(process.env.DB_POOL_SIZE || 10),
    ssl: process.env.DB_SSL === "true" || process.env.DB_HOST?.includes("postgres.database.azure.com") ? { rejectUnauthorized: false } : false
});