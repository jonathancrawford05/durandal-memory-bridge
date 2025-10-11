-- Conversation-First Schema Enhancement
-- Adds support for storing full conversations with timestamps

-- New: Conversations table to group related exchanges
CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,                    -- e.g., 'conv_20251010_abc123'
    title TEXT,                             -- User-provided or auto-generated
    summary TEXT,                           -- What this conversation was about
    project TEXT,                           -- Project context
    tags TEXT,                              -- JSON array: ["python", "api", "optimization"]
    turn_count INTEGER DEFAULT 0,           -- Number of user-assistant exchanges
    code_block_count INTEGER DEFAULT 0,     -- Number of code snippets extracted
    languages TEXT,                         -- JSON array: ["python", "javascript"]
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT                           -- JSON: additional user-provided context
);

-- Extend memories table for conversation support
-- Add columns if they don't exist (safe migration)
ALTER TABLE memories ADD COLUMN conversation_id TEXT;
ALTER TABLE memories ADD COLUMN turn_number INTEGER;
ALTER TABLE memories ADD COLUMN role TEXT CHECK (role IN ('user', 'assistant', 'code', 'artifact', 'context'));
ALTER TABLE memories ADD COLUMN language TEXT;
ALTER TABLE memories ADD COLUMN parent_turn INTEGER;
ALTER TABLE memories ADD COLUMN timestamp DATETIME DEFAULT CURRENT_TIMESTAMP;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_conversation_turns ON memories(conversation_id, turn_number);
CREATE INDEX IF NOT EXISTS idx_conversation_code ON memories(conversation_id, language) WHERE language IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversation_role ON memories(conversation_id, role);
CREATE INDEX IF NOT EXISTS idx_conversations_created ON conversations(created_at);
CREATE INDEX IF NOT EXISTS idx_conversations_project ON conversations(project) WHERE project IS NOT NULL;

-- Full-text search support (optional, for advanced searching)
-- CREATE VIRTUAL TABLE IF NOT EXISTS conversations_fts USING fts5(title, summary, tags, content='conversations', content_rowid='rowid');
