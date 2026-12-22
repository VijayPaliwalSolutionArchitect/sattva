-- PostgreSQL 16 initialization script for Sattva
-- Enables vector similarity search (pgvector) and fuzzy trigram matching (pg_trgm).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
