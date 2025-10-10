# CLAUDE.md - MCP Server Development Guide

This file provides guidance when working with the **Durandal MCP Server** code.

## Project Overview

**Durandal MCP Server** is a standalone, zero-config Model Context Protocol (MCP) server that provides persistent memory capabilities for Claude Code. The system stores, searches, and retrieves memories using SQLite.

**Key Features:**
- ✅ No API keys required
- ✅ Zero configuration - works out of the box
- ✅ SQLite-based persistent storage
- ✅ Advanced RAMR caching for performance
- ✅ Comprehensive logging and error handling
- ✅ Built-in test suite

## Quick Commands

```bash
# Start the MCP server (stdio transport)
npm start
# or
node durandal-mcp-server-v3.js

# Run built-in test suite
npm test
# or
node durandal-mcp-server-v3.js --test

# Install globally for Claude Code
npm install -g

# Add to Claude Code
claude mcp add durandal-memory -- durandal-mcp  # If installed globally
claude mcp add durandal-memory -- node /full/path/to/durandal-mcp-server-v3.js

# Verify connection
claude mcp list
```

## Environment Variables

Configure the server behavior with these optional environment variables:

```bash
# Logging levels
CONSOLE_LOG_LEVEL=warn    # Terminal output: error/warn/info/debug (default: warn)
FILE_LOG_LEVEL=info       # File output: error/warn/info/debug (default: info)
LOG_LEVEL=warn           # Legacy: sets both console and file levels

# Database
DATABASE_PATH=./durandal-mcp-memory.db  # SQLite database path

# Debug options
VERBOSE=false            # Enable verbose logging
DEBUG=false              # Enable debug mode
LOG_MCP_TOOLS=false      # Log MCP tool calls
```

## Architecture

### Core Components

```
┌─────────────────────────────────────────────────┐
│         durandal-mcp-server-v3.js               │
│  • MCP Protocol Implementation                  │
│  • 7 Memory Tools (store, search, context...)  │
│  • stdio Transport                              │
│  • RAMR Cache Integration                       │
└───────────────┬─────────────────────────────────┘
                │
      ┌─────────┴─────────────────┬─────────────┐
      │                           │             │
┌─────▼──────┐         ┌──────────▼───┐  ┌──────▼──┐
│ db-adapter │         │    logger    │  │  errors │
│  SQLite    │         │  Structured  │  │ Custom  │
│ Operations │         │   Logging    │  │ Errors  │
└────────────┘         └──────────────┘  └─────────┘
```

### File Structure

**Core Files** (Always edit these when working on the server):
- **durandal-mcp-server-v3.js** - Main MCP server entry point
- **db-adapter.js** - Database operations and schema
- **logger.js** - Logging system
- **errors.js** - Error handling and custom error types
- **test-runner.js** - Built-in test suite

**Supporting Files**:
- **mcp-db-client.js** - Extended database client for advanced operations
- **db-discovery.js** - Project discovery utilities
- **db-migrate.js** - Database migration system
- **assign-projects.js** - Project assignment features
- **update-checker.js** - Version checking

**Configuration**:
- **package.json** - NPM package metadata and scripts
- **mcp-bundle.json** - MCP server metadata
- **.env.mcp-minimal** - Example environment configuration
- **.gitignore** - Git ignore rules

**Documentation**:
- **README.md** - User-facing documentation
- **CLAUDE.md** - This file (development guide)
- **CHANGELOG.md** - Version history
- **LICENSE** - MIT License

**Generated Files** (Do not edit):
- `durandal-mcp-memory.db` - SQLite database (auto-created)
- Log files (if file logging is enabled)

## Database Schema

```sql
CREATE TABLE memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    metadata TEXT,
    category TEXT,
    keywords TEXT,
    importance REAL DEFAULT 0.5,
    access_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    last_accessed TEXT DEFAULT CURRENT_TIMESTAMP
)
```

## MCP Tools

The server exposes 7 tools to Claude Code:

1. **store_memory** - Store new memories with automatic categorization
   - Parameters: content, metadata, category, keywords, importance
   - Auto-extracts keywords and categories if not provided

2. **search_memories** - Search memories with filters
   - Parameters: query, category, importance_threshold, limit
   - Returns ranked results with relevance scores

3. **get_context** - Retrieve recent memories and statistics
   - Parameters: limit, category
   - Returns context window with memory stats

4. **optimize_memory** - Run database maintenance
   - Cleans up old/unused memories
   - Rebuilds indexes
   - Updates statistics

5. **get_status** - System health dashboard
   - Memory count and categories
   - Cache performance
   - Database size
   - Uptime statistics

6. **configure_logging** - Runtime log level adjustment
   - Parameters: console_level, file_level
   - Change logging without restart

7. **get_logs** - Retrieve session logs
   - Parameters: level, limit
   - Filter and retrieve recent log entries

## RAMR Cache System

**Rapid Access Memory Register** - Intelligent in-memory caching:
- Caches frequently accessed memories
- TTL-based expiration (default: 1 hour)
- Importance-based prioritization
- Automatic prefetching of related memories
- Cache hit/miss tracking for performance monitoring

## Development Workflow

### Making Changes

1. **Test locally first**
   ```bash
   node durandal-mcp-server-v3.js --test
   ```

2. **Test with Claude Code**
   ```bash
   claude mcp add durandal-memory-test -- node /path/to/durandal-mcp-server-v3.js
   # Try it out in Claude Code
   claude mcp remove durandal-memory-test
   ```

3. **Commit changes**
   ```bash
   git add .
   git commit -m "feat: description of changes"
   git push
   ```

### Error Handling Strategy

- All errors caught and logged via logger.js
- Custom error types in errors.js:
  - `MCPError` - MCP protocol errors
  - `ValidationError` - Input validation failures
  - `DatabaseError` - SQLite operation failures
  - `CacheError` - RAMR cache issues
- Errors returned to Claude Code as MCP error responses
- Graceful degradation (e.g., cache failures don't block operations)

### Logging Best Practices

```javascript
// Use appropriate log levels
logger.debug('Detailed debugging info');
logger.info('Important events');
logger.warn('Concerning but non-critical');
logger.error('Errors that need attention');

// Include context
logger.info('Memory stored', { 
  id: memory.id, 
  category: memory.category 
});

// Log tool calls
if (process.env.LOG_MCP_TOOLS) {
  logger.debug('Tool called', { 
    tool: 'store_memory', 
    params 
  });
}
```

### Testing Strategy

The built-in test suite (`test-runner.js`) covers:
- ✅ Database connection and schema validation
- ✅ Memory CRUD operations
- ✅ Search functionality and ranking
- ✅ Context retrieval
- ✅ Optimization routines
- ✅ RAMR cache performance
- ✅ Error handling edge cases
- ✅ MCP tool responses

Run tests after any changes:
```bash
npm test
```

### Common Development Tasks

**Adding a new MCP tool:**
1. Add tool definition in `ListToolsRequestSchema` handler
2. Implement tool logic in `CallToolRequestSchema` handler
3. Add database operations to `db-adapter.js` if needed
4. Add tests to `test-runner.js`
5. Update README.md with tool documentation

**Modifying the database schema:**
1. Update schema in `db-adapter.js`
2. Add migration in `db-migrate.js`
3. Test migration with existing databases
4. Update tests in `test-runner.js`

**Improving RAMR cache:**
1. Modify caching logic in `durandal-mcp-server-v3.js`
2. Adjust TTL, size limits, or eviction policy
3. Test cache hit rates with `get_status` tool
4. Monitor performance impact

## Debugging

### Enable Debug Output

```bash
# Maximum verbosity
DEBUG=true CONSOLE_LOG_LEVEL=debug LOG_MCP_TOOLS=true node durandal-mcp-server-v3.js
```

### Common Issues

**stdio communication errors:**
- Check that server is using stdio transport (not HTTP)
- Verify no console.log() statements (use logger instead)
- Ensure JSON responses are properly formatted

**Database locked errors:**
- Check for concurrent access
- Verify WAL mode is enabled
- Review transaction handling

**Cache inconsistencies:**
- Monitor cache hit/miss ratio with `get_status`
- Verify TTL and eviction logic
- Check memory usage

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/new-tool

# Make changes and test
npm test

# Commit with conventional commits
git commit -m "feat: add new_tool for X"

# Push and create PR
git push -u origin feature/new-tool
```

### Commit Message Conventions

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `perf:` - Performance improvements
- `refactor:` - Code refactoring
- `test:` - Test updates
- `chore:` - Maintenance tasks

## Changelog Format

When releasing new versions, update CHANGELOG.md:

```markdown
### [X.Y.Z] - YYYY-MM-DD

**Core Change:** One-line summary

**What This Means for Users:** Plain-language explanation

**New Features:**
- Feature 1
- Feature 2

**Bug Fixes:**
- Fix 1
- Fix 2

**Files Changed:**
- file1.js - description
- file2.js - description
```

## Performance Optimization

### Tips for keeping the server fast:
1. Use RAMR cache for frequently accessed memories
2. Limit search result sets (default: 10 results)
3. Use prepared statements for all database queries
4. Index category and keywords columns
5. Run optimize_memory periodically
6. Monitor cache hit rates

### Benchmarking

```bash
# Run performance tests
node durandal-mcp-server-v3.js --test

# Check for:
# - Search query time < 50ms
# - Cache hit rate > 80%
# - Memory storage < 10ms
# - Database size growth reasonable
```

## Security Considerations

- ✅ All data stored locally (no external API calls)
- ✅ Prepared statements prevent SQL injection
- ✅ Input validation on all tool parameters
- ✅ No sensitive data in logs (unless debug mode)
- ✅ Database file permissions restricted
- ✅ No telemetry or tracking

## Resources

- **MCP Protocol**: https://modelcontextprotocol.io
- **SQLite Docs**: https://www.sqlite.org/docs.html
- **Node.js Best Practices**: https://github.com/goldbergyoni/nodebestpractices

---

**Remember:** This is a minimal MCP server for Claude Code. No API keys, no complex configuration, just reliable persistent memory.
