# Durandal MCP Server

**Zero-config persistent memory for Claude Code** - No API keys required!

A lightweight Model Context Protocol (MCP) server that gives Claude Code persistent memory capabilities using SQLite. Store, search, and recall information across conversations without any configuration.

## 🎯 What Is This?

This is a **standalone MCP server** that provides memory tools to Claude Code. It's NOT a full application - just a simple memory layer that runs locally on your machine.

**Key Points:**
- ✅ **No API keys needed** - Works directly with Claude Code
- ✅ **Zero configuration** - Just install and run
- ✅ **SQLite-based** - Persistent storage with no database setup
- ✅ **7 memory tools** - Store, search, recall, optimize, and monitor
- ✅ **Built-in tests** - Verify everything works

## 📦 Quick Start

### Installation

```bash
# Clone or download this repository
git clone <your-repo-url>
cd durandal-memory-bridge

# Install dependencies
npm install

# Test it works
npm test
```

### Add to Claude Code

**Option 1: Using Node directly**
```bash
# Add to Claude Code MCP configuration
claude mcp add durandal-memory -- node /full/path/to/durandal-mcp-server-v3.js

# Verify it's connected
claude mcp list
```

**Option 2: Install globally (recommended)**
```bash
# Install globally
npm install -g

# Add to Claude Code
claude mcp add durandal-memory -- durandal-mcp

# Verify
claude mcp list
```

**Option 3: Manual configuration**

Edit your Claude Code settings file:
- **Windows**: `%USERPROFILE%\.claude\settings.json`
- **macOS/Linux**: `~/.claude/settings.json`

Add this to the `mcpServers` section:
```json
{
  "mcpServers": {
    "durandal-memory": {
      "command": "node",
      "args": ["/full/path/to/durandal-mcp-server-v3.js"]
    }
  }
}
```

## 🛠️ Available Tools

Once connected, Claude Code can use these memory tools:

| Tool | Description |
|------|-------------|
| `store_memory` | Store information with automatic categorization |
| `search_memories` | Search by keywords, categories, or importance |
| `get_context` | Get recent memories and system stats |
| `optimize_memory` | Run database maintenance and cleanup |
| `get_status` | View system health and memory statistics |
| `configure_logging` | Adjust log levels at runtime |
| `get_logs` | Retrieve and filter session logs |

## 💬 Usage Examples

Try these prompts in Claude Code:

```
Store this memory: I prefer React with TypeScript for frontend development

Search for my frontend preferences

What do you remember about my coding preferences?

Show me system status
```

Claude Code will automatically use the memory tools when relevant!

## ⚙️ Configuration (Optional)

The server works with zero configuration, but you can customize it:

Create a `.env` file:
```env
# Database location (default: ./durandal-mcp-memory.db)
DATABASE_PATH=./my-memories.db

# Console logging level: error, warn, info, debug (default: warn)
CONSOLE_LOG_LEVEL=warn

# File logging level (default: info)
FILE_LOG_LEVEL=info

# Enable verbose output (default: false)
VERBOSE=false

# Enable debug mode (default: false)
DEBUG=false

# Log MCP tool calls (default: false)
LOG_MCP_TOOLS=false
```

Or use environment variables:
```bash
# Temporary for this session
CONSOLE_LOG_LEVEL=debug node durandal-mcp-server-v3.js

# Or permanently in your shell profile
export DATABASE_PATH="$HOME/.durandal/memories.db"
```

## 🧪 Testing

Run the built-in test suite:
```bash
npm test
# or
node durandal-mcp-server-v3.js --test
```

This tests:
- ✅ Database connection and schema
- ✅ Memory storage and retrieval
- ✅ Search functionality
- ✅ Context management
- ✅ Optimization routines
- ✅ RAMR cache performance
- ✅ Error handling

## 🏗️ Architecture

```
┌─────────────────────┐
│   Claude Code       │
│   (Client)          │
└──────────┬──────────┘
           │ stdio
           │ MCP Protocol
┌──────────▼──────────┐
│ durandal-mcp-server │
│  - 7 MCP Tools      │
│  - RAMR Cache       │
│  - Logger           │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│  db-adapter.js      │
│  SQLite Operations  │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   SQLite Database   │
│  (Local File)       │
└─────────────────────┘
```

### Core Components

- **durandal-mcp-server-v3.js** - MCP server implementation with stdio transport
- **db-adapter.js** - SQLite database interface and schema management
- **logger.js** - Structured logging with configurable levels
- **errors.js** - Custom error types and centralized error handling
- **test-runner.js** - Comprehensive test suite
- **mcp-db-client.js** - Extended database client for advanced features

### Database Schema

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

### RAMR Cache

The server includes an intelligent in-memory cache (Rapid Access Memory Register):
- Hot cache for frequently accessed memories
- TTL-based expiration
- Importance-based prioritization
- Prefetches related memories

## 🔧 Troubleshooting

### Server won't start
```bash
# Check Node.js version (needs 18+)
node --version

# Test the server directly
node durandal-mcp-server-v3.js --test
```

### Claude Code can't connect
```bash
# Verify MCP server is listed
claude mcp list

# Check the command path is correct
which node
which durandal-mcp

# Try removing and re-adding
claude mcp remove durandal-memory
claude mcp add durandal-memory -- node /full/path/to/durandal-mcp-server-v3.js
```

### Database issues
```bash
# Check database file exists and is writable
ls -lh durandal-mcp-memory.db

# Delete and recreate (WARNING: loses all memories)
rm durandal-mcp-memory.db
node durandal-mcp-server-v3.js --test
```

### Enable debug logging
```bash
# Run with debug output
DEBUG=true CONSOLE_LOG_LEVEL=debug node durandal-mcp-server-v3.js
```

## 📁 Project Structure

```
durandal-memory-bridge/
├── durandal-mcp-server-v3.js   # Main MCP server
├── db-adapter.js               # Database operations
├── logger.js                   # Logging system
├── errors.js                   # Error handling
├── test-runner.js              # Test suite
├── mcp-db-client.js           # Extended DB client
├── db-discovery.js            # Project discovery
├── db-migrate.js              # Database migrations
├── assign-projects.js         # Project assignment
├── update-checker.js          # Version checking
├── package.json               # Dependencies
├── .env.mcp-minimal           # Config example
├── mcp-bundle.json            # MCP metadata
└── README.md                  # This file
```

## 🔒 Security & Privacy

- **All data stored locally** - Your memories never leave your machine
- **No API calls** - The server doesn't connect to external services
- **SQLite encryption** - Optional database encryption support
- **No telemetry** - Zero tracking or analytics

## 🤝 Contributing

This is a minimal MCP server. Contributions welcome for:
- Bug fixes
- Performance improvements
- Additional memory tools
- Better error handling
- Documentation improvements

## 📄 License

MIT License - See LICENSE file

## 🆘 Support

- **Issues**: Open an issue on GitHub
- **Questions**: Use GitHub Discussions
- **Documentation**: See CLAUDE.md for development guide

## 🚀 What's Next?

Once you have the basic MCP server running:
1. ✅ Store some test memories
2. ✅ Search and verify retrieval works
3. ✅ Experiment with different memory types
4. ✅ Build your own MCP tools based on this code

## ℹ️ FAQ

**Q: Do I need an API key?**  
A: No! This MCP server works directly with Claude Code. No API keys needed.

**Q: Will this work with other AI assistants?**  
A: This is designed for Claude Code specifically, but the MCP protocol is standardized, so it could work with other MCP-compatible clients.

**Q: How much disk space does it use?**  
A: Very minimal - typically under 10MB for thousands of memories.

**Q: Can I use PostgreSQL instead of SQLite?**  
A: Not in this minimal version. SQLite is perfect for local memory storage.

**Q: Is this the full Durandal application?**  
A: No, this is just the MCP server component. The full application has many more features and requires API keys.

---

**Built with ❤️ for the Claude Code community**
