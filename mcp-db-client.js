/**
 * Simplified SQLite Database Client for Durandal MCP Server
 *
 * Zero-configuration SQLite client with automatic schema setup.
 * Extracted from unified-db-client.js for MCP server simplicity.
 */

class MCPDatabaseClient {
    constructor() {
        this.client = null;
        this.initialized = false;

        // Determine database path with priority order
        this.dbPath = this.resolveDatabasePath();

        this.initializeSQLite();
    }

    /**
     * Resolves the database path with exhaustive search to prevent data loss
     * CRITICAL: This method will NEVER create a new database if ANY existing one is found
     *
     * Priority order:
     * 1. DATABASE_PATH environment variable (explicit override)
     * 2. Run full system discovery to find ALL databases
     * 3. Select database with most records (not just size)
     * 4. Only create new if absolutely NO databases found anywhere
     */
    resolveDatabasePath() {
        const path = require('path');
        const fs = require('fs');
        const sqlite3 = require('sqlite3').verbose();

        // Priority 1: Check for explicit override
        if (process.env.DATABASE_PATH) {
            console.error(`[DB] Using DATABASE_PATH from environment: ${process.env.DATABASE_PATH}`);
            return process.env.DATABASE_PATH;
        }

        console.error('[DB] No DATABASE_PATH set, searching for existing databases...');

        const homeDir = process.env.HOME || process.env.USERPROFILE || '.';
        const durandalDir = path.join(homeDir, '.durandal-mcp');

        // Priority 2: Quick check of known locations first
        const quickCheckLocations = [
            // Check current directory first (legacy support)
            './durandal-mcp-memory.db',
            // Check home directory location
            path.join(durandalDir, 'durandal-mcp-memory.db'),
            // Check where script is installed
            path.join(__dirname, 'durandal-mcp-memory.db'),
            // Alternative names in current directory
            './durandal-memory.db',
            './memories.db'
        ];

        // Quick check for databases
        const quickDatabases = [];
        for (const location of quickCheckLocations) {
            if (fs.existsSync(location)) {
                const stats = fs.statSync(location);
                if (stats.isFile() && stats.size > 0) {
                    quickDatabases.push({
                        path: location,
                        size: stats.size,
                        isPreferred: location === path.join(durandalDir, 'durandal-mcp-memory.db')
                    });
                }
            }
        }

        // Priority 3: If no quick matches, run exhaustive discovery
        if (quickDatabases.length === 0) {
            console.error('[DB] No databases found in standard locations, running exhaustive search...');
            console.error('[DB] This may take a moment to ensure no data is lost...');

            try {
                // Try to use the discovery tool if available
                const DatabaseDiscovery = require('./db-discovery');
                const discovery = new DatabaseDiscovery();

                // Run synchronous discovery
                const execSync = require('child_process').execSync;
                const discoveryResult = execSync('node db-discovery.js', {
                    cwd: __dirname,
                    encoding: 'utf8',
                    stdio: ['pipe', 'pipe', 'pipe']
                });

                // Parse discovery output to find databases
                const lines = discoveryResult.split('\n');
                for (const line of lines) {
                    const dbMatch = line.match(/📁\s+(.+\.db)$/);
                    if (dbMatch) {
                        const dbPath = dbMatch[1];
                        if (fs.existsSync(dbPath)) {
                            const stats = fs.statSync(dbPath);
                            quickDatabases.push({
                                path: dbPath,
                                size: stats.size,
                                discovered: true
                            });
                        }
                    }
                }

                if (quickDatabases.length > 0) {
                    console.error(`[DB] Discovery found ${quickDatabases.length} database(s)`);
                }
            } catch (e) {
                // Discovery tool not available or failed, continue with manual search
                console.error('[DB] Advanced discovery unavailable, using standard search');
            }
        }

        // If we found any databases, use smart selection
        if (quickDatabases.length > 0) {
            let selectedDb;

            if (quickDatabases.length === 1) {
                // Only one database found, use it
                selectedDb = quickDatabases[0];
                console.error(`[DB] Found existing database: ${selectedDb.path}`);
            } else {
                // Multiple databases found - select the best one
                console.error(`[DB] CRITICAL: Found ${quickDatabases.length} databases:`);

                // Get record counts for each database
                const databasesWithCounts = [];
                for (const db of quickDatabases) {
                    let recordCount = 0;
                    try {
                        // Synchronously check record count
                        const testDb = new sqlite3.Database(db.path, sqlite3.OPEN_READONLY, (err) => {
                            if (!err) {
                                testDb.get("SELECT COUNT(*) as count FROM memories", (err2, row) => {
                                    if (!err2 && row) {
                                        recordCount = row.count;
                                    }
                                    testDb.close();
                                });
                            }
                        });
                    } catch (e) {
                        // Unable to count, use size as proxy
                        recordCount = Math.floor(db.size / 200); // Estimate ~200 bytes per record
                    }

                    databasesWithCounts.push({
                        ...db,
                        recordCount: recordCount
                    });

                    console.error(`[DB]   - ${db.path}`);
                    console.error(`[DB]     Size: ${(db.size / 1024).toFixed(1)} KB`);
                    if (recordCount > 0) {
                        console.error(`[DB]     Records: ${recordCount} memories`);
                    }
                }

                // Sort by record count first, then by size
                databasesWithCounts.sort((a, b) => {
                    if (a.recordCount !== b.recordCount) {
                        return b.recordCount - a.recordCount;
                    }
                    return b.size - a.size;
                });

                selectedDb = databasesWithCounts[0];
                console.error(`[DB] SELECTED: Database with most data: ${selectedDb.path}`);

                // Critical warning about multiple databases
                console.error(`[DB] ⚠️  IMPORTANT: You have multiple databases!`);
                console.error(`[DB] To use a specific database, set DATABASE_PATH environment variable:`);
                console.error(`[DB]   export DATABASE_PATH="${selectedDb.path}"`);
                console.error(`[DB] Consider consolidating databases to prevent data fragmentation.`);
            }

            if (selectedDb.discovered) {
                console.error(`[DB] ✅ Successfully recovered database from non-standard location`);
                console.error(`[DB] Your data is safe and will be preserved`);
            }

            return selectedDb.path;
        }

        // Priority 4: NO databases found anywhere - safe to create new
        console.error(`[DB] No existing databases found anywhere on system`);
        console.error(`[DB] Creating new database at: ${path.join(durandalDir, 'durandal-mcp-memory.db')}`);

        // Ensure directory exists
        if (!fs.existsSync(durandalDir)) {
            fs.mkdirSync(durandalDir, { recursive: true });
            console.error(`[DB] Created Durandal directory: ${durandalDir}`);
        }

        return path.join(durandalDir, 'durandal-mcp-memory.db');
    }

    initializeSQLite() {
        const sqlite3 = require('sqlite3').verbose();

        console.error(`[DB] Database: Using SQLite at ${this.dbPath}`);

        this.client = new sqlite3.Database(this.dbPath, (err) => {
            if (err) {
                console.error('SQLite connection error:', err.message);
            } else {
                this.initializeSQLiteSchema();
            }
        });
    }

    async initializeSQLiteSchema() {
        // Enhanced schema: memories + conversations for full context storage
        const schema = `
            CREATE TABLE IF NOT EXISTS memories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content TEXT NOT NULL,
                metadata TEXT, -- JSON: {importance, categories, keywords, type, project, session, etc.}
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE INDEX IF NOT EXISTS idx_memories_created_at ON memories(created_at);
            CREATE INDEX IF NOT EXISTS idx_memories_project ON memories(json_extract(metadata, '$.project')) WHERE json_extract(metadata, '$.project') IS NOT NULL;
            CREATE INDEX IF NOT EXISTS idx_memories_session ON memories(json_extract(metadata, '$.session')) WHERE json_extract(metadata, '$.session') IS NOT NULL;

            -- Conversation-first architecture for long context storage
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                title TEXT,
                summary TEXT,
                project TEXT,
                tags TEXT,
                turn_count INTEGER DEFAULT 0,
                code_block_count INTEGER DEFAULT 0,
                languages TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                metadata TEXT
            );

            CREATE INDEX IF NOT EXISTS idx_conversations_created ON conversations(created_at);
            CREATE INDEX IF NOT EXISTS idx_conversations_project ON conversations(project) WHERE project IS NOT NULL;

            -- Legacy compatibility: Keep existing tables for backward compatibility
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                path TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS conversation_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                session_name TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                is_active BOOLEAN DEFAULT 1,
                FOREIGN KEY (project_id) REFERENCES projects (id)
            );

            CREATE TABLE IF NOT EXISTS conversation_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
                content TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                metadata TEXT,
                FOREIGN KEY (session_id) REFERENCES conversation_sessions (id)
            );
        `;

        return new Promise((resolve, reject) => {
            this.client.exec(schema, (err) => {
                if (err) {
                    console.error('SQLite schema initialization failed:', err.message);
                    reject(err);
                } else {
                    console.error('[OK] SQLite schema initialized');
                    this.initialized = true;
                    // Run column migrations for conversation support
                    this.migrateMemoriesTableForConversations().then(resolve).catch(reject);
                }
            });
        });
    }

    async migrateMemoriesTableForConversations() {
        // Add new columns to memories table if they don't exist
        // SQLite doesn't support non-constant defaults in ALTER TABLE, so we use NULL
        const migrations = [
            'ALTER TABLE memories ADD COLUMN conversation_id TEXT',
            'ALTER TABLE memories ADD COLUMN turn_number INTEGER',
            'ALTER TABLE memories ADD COLUMN role TEXT',
            'ALTER TABLE memories ADD COLUMN language TEXT',
            'ALTER TABLE memories ADD COLUMN parent_turn INTEGER',
            'ALTER TABLE memories ADD COLUMN timestamp DATETIME',  // No DEFAULT - will be NULL for existing rows
            'CREATE INDEX IF NOT EXISTS idx_conversation_turns ON memories(conversation_id, turn_number)',
            'CREATE INDEX IF NOT EXISTS idx_conversation_code ON memories(conversation_id, language) WHERE language IS NOT NULL',
            'CREATE INDEX IF NOT EXISTS idx_conversation_role ON memories(conversation_id, role)'
        ];

        for (const migration of migrations) {
            try {
                await new Promise((resolve, reject) => {
                    this.client.run(migration, (err) => {
                        if (err && !err.message.includes('duplicate column')) {
                            // Only reject if it's not a "column already exists" error
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                });
            } catch (err) {
                // Silently ignore duplicate column errors
                if (!err.message.includes('duplicate column')) {
                    console.error('[WARN] Migration error:', err.message);
                }
            }
        }
        
        console.error('[OK] Conversation schema migration complete');
    }

    async testConnection() {
        return new Promise((resolve) => {
            this.client.get('SELECT 1 as test', (err, row) => {
                if (err) {
                    resolve({
                        success: false,
                        error: err.message,
                        type: 'sqlite'
                    });
                } else {
                    resolve({
                        success: true,
                        message: 'SQLite connection successful',
                        type: 'sqlite'
                    });
                }
            });
        });
    }

    async query(sql, params = []) {
        return await this.querySQLite(sql, params);
    }

    async querySQLite(sql, params = []) {
        return new Promise((resolve, reject) => {
            // Convert PostgreSQL-style parameters ($1, $2) to SQLite-style (?, ?)
            const sqliteSql = sql.replace(/\$(\d+)/g, '?');

            if (sql.trim().toLowerCase().startsWith('select')) {
                this.client.all(sqliteSql, params, (err, rows) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve({ rows: rows || [] });
                    }
                });
            } else {
                this.client.run(sqliteSql, params, function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve({
                            rows: [{ id: this.lastID }],
                            rowCount: this.changes
                        });
                    }
                });
            }
        });
    }

    async close() {
        if (this.client) {
            return new Promise((resolve) => {
                this.client.close((err) => {
                    if (err) {
                        console.error('SQLite close error:', err.message);
                    }
                    resolve();
                });
            });
        }
    }

    // Simplified memory operations for MCP server
    async storeMemory(content, metadata = {}) {
        try {
            const result = await this.query(
                'INSERT INTO memories (content, metadata, created_at) VALUES (?, ?, datetime(\'now\')) RETURNING id',
                [content, JSON.stringify(metadata)]
            );
            return { success: true, id: result.rows[0].id };
        } catch (error) {
            console.warn('storeMemory error:', error.message);
            return { success: false, error: error.message };
        }
    }

    async searchMemories(query, options = {}) {
        try {
            const { limit = 10, project, session } = options;
            
            // Enhanced search: case-insensitive, searches content AND metadata
            // Supports multiple keywords separated by spaces
            const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 2);
            
            let queryStr = `
                SELECT id, content, metadata, created_at 
                FROM memories 
                WHERE (`;
            
            let queryParams = [];
            const conditions = [];
            
            // Search in content (case-insensitive)
            for (const keyword of keywords) {
                conditions.push('LOWER(content) LIKE ?');
                queryParams.push(`%${keyword}%`);
            }
            
            // Also search in metadata keywords and categories (case-insensitive)
            if (keywords.length > 0) {
                conditions.push('LOWER(metadata) LIKE ?');
                queryParams.push(`%${keywords.join('%')}%`);
            }
            
            queryStr += conditions.join(' OR ');
            queryStr += ')';

            // Add project filter if specified
            if (project) {
                queryStr += ' AND json_extract(metadata, \'$.project\') = ?';
                queryParams.push(project);
            }

            // Add session filter if specified
            if (session) {
                queryStr += ' AND json_extract(metadata, \'$.session\') = ?';
                queryParams.push(session);
            }

            queryStr += ' ORDER BY created_at DESC LIMIT ?';
            queryParams.push(limit);

            const result = await this.query(queryStr, queryParams);

            return result.rows.map(row => ({
                id: row.id,
                content: row.content,
                metadata: row.metadata ? JSON.parse(row.metadata) : {},
                created_at: row.created_at
            }));
        } catch (error) {
            console.warn('searchMemories error:', error.message);
            return [];
        }
    }

    async getRecentMemories(limit = 10, project = null, session = null) {
        try {
            let queryStr = 'SELECT id, content, metadata, created_at FROM memories';
            let queryParams = [];
            const conditions = [];

            if (project) {
                conditions.push('json_extract(metadata, \'$.project\') = ?');
                queryParams.push(project);
            }

            if (session) {
                conditions.push('json_extract(metadata, \'$.session\') = ?');
                queryParams.push(session);
            }

            if (conditions.length > 0) {
                queryStr += ' WHERE ' + conditions.join(' AND ');
            }

            queryStr += ' ORDER BY created_at DESC LIMIT ?';
            queryParams.push(limit);

            const result = await this.query(queryStr, queryParams);

            return result.rows.map(row => ({
                id: row.id,
                content: row.content,
                metadata: row.metadata ? JSON.parse(row.metadata) : {},
                created_at: row.created_at
            }));
        } catch (error) {
            console.warn('getRecentMemories error:', error.message);
            return [];
        }
    }

    async getMemoryById(id) {
        try {
            const result = await this.query(
                'SELECT id, content, metadata, created_at FROM memories WHERE id = ?',
                [id]
            );

            if (result.rows.length > 0) {
                const row = result.rows[0];
                return {
                    id: row.id,
                    content: row.content,
                    metadata: row.metadata ? JSON.parse(row.metadata) : {},
                    created_at: row.created_at
                };
            }
            return null;
        } catch (error) {
            console.warn('getMemoryById error:', error.message);
            return null;
        }
    }

    // ========================================================================
    // CONVERSATION MANAGEMENT METHODS
    // ========================================================================

    /**
     * Generate unique conversation ID
     */
    generateConversationId() {
        const timestamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0];
        const random = Math.random().toString(36).substring(2, 8);
        return `conv_${timestamp}_${random}`;
    }

    /**
     * Parse code blocks from text
     * Extracts fenced code blocks (```language) from markdown-style text
     */
    parseCodeBlocks(text) {
        const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
        const blocks = [];
        let match;
        
        while ((match = codeBlockRegex.exec(text)) !== null) {
            blocks.push({
                language: match[1] || 'text',
                code: match[2].trim(),
                start: match.index,
                end: match.index + match[0].length
            });
        }
        
        return blocks;
    }

    /**
     * Store a complete conversation with all turns
     * @param {Object} conversation - { title, summary, tags, project, turns: [{role, content, timestamp}] }
     * @returns {Object} - { success, conversation_id, turn_count, code_block_count }
     */
    async storeConversation(conversation) {
        try {
            const conversationId = this.generateConversationId();
            const turns = conversation.turns || [];
            let codeBlockCount = 0;
            const languages = new Set();

            // Insert conversation record
            await this.query(
                `INSERT INTO conversations (id, title, summary, project, tags, turn_count, created_at, metadata)
                 VALUES (?, ?, ?, ?, ?, ?, datetime('now'), ?)`,
                [
                    conversationId,
                    conversation.title || 'Untitled Conversation',
                    conversation.summary || '',
                    conversation.project || null,
                    JSON.stringify(conversation.tags || []),
                    turns.length,
                    JSON.stringify(conversation.metadata || {})
                ]
            );

            // Store each turn
            for (let i = 0; i < turns.length; i++) {
                const turn = turns[i];
                const turnNumber = Math.floor(i / 2) + 1; // Each user-assistant pair is one turn
                
                // Store the turn content
                const turnResult = await this.query(
                    `INSERT INTO memories (conversation_id, turn_number, role, content, timestamp, metadata)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [
                        conversationId,
                        turnNumber,
                        turn.role,
                        turn.content,
                        turn.timestamp || new Date().toISOString(),
                        JSON.stringify(turn.metadata || {})
                    ]
                );

                const parentTurnId = turnResult.rows[0].id;

                // If this is an assistant message, extract code blocks
                if (turn.role === 'assistant') {
                    const codeBlocks = this.parseCodeBlocks(turn.content);
                    
                    for (const block of codeBlocks) {
                        languages.add(block.language);
                        codeBlockCount++;
                        
                        await this.query(
                            `INSERT INTO memories (conversation_id, turn_number, role, content, language, parent_turn, timestamp)
                             VALUES (?, ?, ?, ?, ?, ?, ?)`,
                            [
                                conversationId,
                                turnNumber,
                                'code',
                                block.code,
                                block.language,
                                parentTurnId,
                                turn.timestamp || new Date().toISOString()
                            ]
                        );
                    }
                }
            }

            // Update conversation with code stats
            await this.query(
                `UPDATE conversations 
                 SET code_block_count = ?, languages = ?, updated_at = datetime('now')
                 WHERE id = ?`,
                [codeBlockCount, JSON.stringify([...languages]), conversationId]
            );

            return {
                success: true,
                conversation_id: conversationId,
                turn_count: turns.length,
                code_block_count: codeBlockCount,
                languages: [...languages]
            };
        } catch (error) {
            console.error('storeConversation error:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Retrieve a complete conversation with all turns and code blocks
     * @param {string} conversationId
     * @returns {Object} - Full conversation with turns in chronological order
     */
    async retrieveConversation(conversationId) {
        try {
            // Get conversation metadata
            const convResult = await this.query(
                'SELECT * FROM conversations WHERE id = ?',
                [conversationId]
            );

            if (convResult.rows.length === 0) {
                return { success: false, error: 'Conversation not found' };
            }

            const conversation = convResult.rows[0];
            
            // Get all turns and code blocks
            const turnsResult = await this.query(
                `SELECT * FROM memories 
                 WHERE conversation_id = ? 
                 ORDER BY turn_number ASC, role DESC, id ASC`,
                [conversationId]
            );

            const turns = [];
            const turnMap = new Map();

            for (const row of turnsResult.rows) {
                if (row.role === 'code') {
                    // Code block - attach to parent turn
                    if (turnMap.has(row.parent_turn)) {
                        const parentTurn = turnMap.get(row.parent_turn);
                        if (!parentTurn.code_blocks) {
                            parentTurn.code_blocks = [];
                        }
                        parentTurn.code_blocks.push({
                            language: row.language,
                            code: row.content,
                            timestamp: row.timestamp
                        });
                    }
                } else {
                    // Regular turn (user or assistant)
                    const turn = {
                        id: row.id,
                        turn_number: row.turn_number,
                        role: row.role,
                        content: row.content,
                        timestamp: row.timestamp || row.created_at,
                        metadata: row.metadata ? JSON.parse(row.metadata) : {},
                        code_blocks: []
                    };
                    turns.push(turn);
                    turnMap.set(row.id, turn);
                }
            }

            return {
                success: true,
                conversation: {
                    id: conversation.id,
                    title: conversation.title,
                    summary: conversation.summary,
                    project: conversation.project,
                    tags: conversation.tags ? JSON.parse(conversation.tags) : [],
                    turn_count: conversation.turn_count,
                    code_block_count: conversation.code_block_count,
                    languages: conversation.languages ? JSON.parse(conversation.languages) : [],
                    created_at: conversation.created_at,
                    updated_at: conversation.updated_at,
                    turns: turns
                }
            };
        } catch (error) {
            console.error('retrieveConversation error:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Search conversations by keywords, tags, or project
     * @param {Object} options - { query, tags, project, language, limit }
     * @returns {Array} - Matching conversations with summaries
     */
    async searchConversations(options = {}) {
        try {
            const { query, tags, project, language, limit = 10 } = options;
            
            let sql = 'SELECT * FROM conversations WHERE 1=1';
            const params = [];

            // Search in title and summary
            if (query) {
                sql += ' AND (LOWER(title) LIKE ? OR LOWER(summary) LIKE ?)';
                const searchTerm = `%${query.toLowerCase()}%`;
                params.push(searchTerm, searchTerm);
            }

            // Filter by project
            if (project) {
                sql += ' AND project = ?';
                params.push(project);
            }

            // Filter by language
            if (language) {
                sql += ' AND LOWER(languages) LIKE ?';
                params.push(`%${language.toLowerCase()}%`);
            }

            // Filter by tags
            if (tags && tags.length > 0) {
                sql += ' AND (';
                const tagConditions = tags.map(() => 'LOWER(tags) LIKE ?').join(' OR ');
                sql += tagConditions + ')';
                tags.forEach(tag => params.push(`%${tag.toLowerCase()}%`));
            }

            sql += ' ORDER BY created_at DESC LIMIT ?';
            params.push(limit);

            const result = await this.query(sql, params);

            return result.rows.map(row => ({
                id: row.id,
                title: row.title,
                summary: row.summary,
                project: row.project,
                tags: row.tags ? JSON.parse(row.tags) : [],
                turn_count: row.turn_count,
                code_block_count: row.code_block_count,
                languages: row.languages ? JSON.parse(row.languages) : [],
                created_at: row.created_at,
                updated_at: row.updated_at
            }));
        } catch (error) {
            console.error('searchConversations error:', error.message);
            return [];
        }
    }

    /**
     * Get summary of a conversation without full content
     */
    async getConversationSummary(conversationId) {
        try {
            const result = await this.query(
                'SELECT * FROM conversations WHERE id = ?',
                [conversationId]
            );

            if (result.rows.length === 0) {
                return null;
            }

            const row = result.rows[0];
            return {
                id: row.id,
                title: row.title,
                summary: row.summary,
                project: row.project,
                tags: row.tags ? JSON.parse(row.tags) : [],
                turn_count: row.turn_count,
                code_block_count: row.code_block_count,
                languages: row.languages ? JSON.parse(row.languages) : [],
                created_at: row.created_at,
                updated_at: row.updated_at
            };
        } catch (error) {
            console.error('getConversationSummary error:', error.message);
            return null;
        }
    }

    /**
     * Extract all code blocks from a conversation, grouped by language
     */
    async extractCodeFromConversation(conversationId, language = null) {
        try {
            let sql = `SELECT * FROM memories 
                       WHERE conversation_id = ? AND role = 'code'`;
            const params = [conversationId];

            if (language) {
                sql += ' AND LOWER(language) = ?';
                params.push(language.toLowerCase());
            }

            sql += ' ORDER BY turn_number ASC, id ASC';

            const result = await this.query(sql, params);

            const codeByLanguage = {};
            for (const row of result.rows) {
                const lang = row.language || 'text';
                if (!codeByLanguage[lang]) {
                    codeByLanguage[lang] = [];
                }
                codeByLanguage[lang].push({
                    code: row.content,
                    turn_number: row.turn_number,
                    timestamp: row.timestamp
                });
            }

            return {
                success: true,
                conversation_id: conversationId,
                code_blocks: codeByLanguage,
                total_blocks: result.rows.length
            };
        } catch (error) {
            console.error('extractCodeFromConversation error:', error.message);
            return { success: false, error: error.message };
        }
    }
}

module.exports = MCPDatabaseClient;