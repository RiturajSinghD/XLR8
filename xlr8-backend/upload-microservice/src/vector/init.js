import { pool } from "./db.js";

export const initpostgre = async ()=>{
    const client = await pool.connect();
    try {
        await client.query(`
            CREATE EXTENSION IF NOT EXISTS vector;
        `);

        try {
            await client.query(`
                ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector(768);
            `);
        } catch (alterErr) {
            console.log("Vector dimension mismatch detected in document_chunks table. Recreating table with 768 dimensions...");
            await client.query(`DROP TABLE IF EXISTS document_chunks CASCADE;`);
        }

        await client.query('BEGIN');

        await client.query(`
            CREATE TABLE IF NOT EXISTS document_chunks(
                id UUID PRIMARY KEY,
                content TEXT,
                embedding VECTOR(768) NOT NULL,
                metadata JSONB,
                created_at TIMESTAMP DEFAULT NOW()
            );
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS document_chunks_embeddings_idx ON document_chunks
            USING hnsw (embedding vector_cosine_ops);
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS document_chunks_user_idx ON document_chunks((metadata->>'user_id'));
        `);
        
        await client.query('COMMIT');
        console.log("※※ PostgreSQL Vector DB Initialized successfully ※※");
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error("Error in initializing postgres :" , error);
    } finally {
        client.release();
    }
}