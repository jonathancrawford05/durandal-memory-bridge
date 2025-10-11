# Creating the Minimal MCP Server Branch

This guide walks you through creating a clean branch with only the essential MCP server files.

## 🎯 Goal

Create a new Git branch containing **only** the MCP server components, removing all the "Full Durandal Application" files that require API keys.

## 📋 What We're Keeping

**Essential MCP Server Files:**
- `durandal-mcp-server-v3.js` - Main server
- `db-adapter.js` - Database operations
- `logger.js` - Logging system
- `errors.js` - Error handling
- `test-runner.js` - Test suite
- `mcp-db-client.js` - Extended DB client
- `db-discovery.js` - Project discovery
- `db-migrate.js` - Database migrations
- `assign-projects.js` - Project assignment
- `update-checker.js` - Version checker
- `package.json` - Dependencies (simplified)
- `.env.mcp-minimal` - Config example
- `mcp-bundle.json` - MCP metadata
- `.gitignore` - Git ignore
- `LICENSE` - License file
- `CHANGELOG.md` - Version history
- `README.md` - Documentation (simplified)
- `CLAUDE.md` - Developer guide (simplified)

## 🚀 Step-by-Step Instructions

### Step 1: Check Current Status

```bash
# Make sure you're in the repository
cd /Users/family_crawfords/projects/claude-mcp/durandal-memory-bridge

# Check current branch
git branch

# Make sure working directory is clean
git status
```

### Step 2: Create New Branch

```bash
# Create and switch to new branch from current main
git checkout -b mcp-server-minimal
```

### Step 3: Remove Unnecessary Files

**Option A: Using Git (Recommended)**

```bash
# List all tracked files
git ls-files > all-files.txt

# Create list of files to keep
cat > keep-files.txt << 'EOF'
durandal-mcp-server-v3.js
db-adapter.js
logger.js
errors.js
test-runner.js
mcp-db-client.js
db-discovery.js
db-migrate.js
assign-projects.js
update-checker.js
package.json
package-lock.json
.env.mcp-minimal
mcp-bundle.json
.gitignore
LICENSE
CHANGELOG.md
EOF

# Remove files not in keep list
while IFS= read -r file; do
    if ! grep -Fxq "$file" keep-files.txt; then
        git rm -f "$file" 2>/dev/null || true
        echo "Removed: $file"
    fi
done < all-files.txt

# Clean up temporary files
rm all-files.txt keep-files.txt
```

**Option B: Manual Cherry-Pick**

```bash
# Remove all files first
git rm -rf .

# Add back only essential files
git checkout HEAD -- durandal-mcp-server-v3.js
git checkout HEAD -- db-adapter.js
git checkout HEAD -- logger.js
git checkout HEAD -- errors.js
git checkout HEAD -- test-runner.js
git checkout HEAD -- mcp-db-client.js
git checkout HEAD -- db-discovery.js
git checkout HEAD -- db-migrate.js
git checkout HEAD -- assign-projects.js
git checkout HEAD -- update-checker.js
git checkout HEAD -- package.json
git checkout HEAD -- package-lock.json
git checkout HEAD -- .env.mcp-minimal
git checkout HEAD -- mcp-bundle.json
git checkout HEAD -- .gitignore
git checkout HEAD -- LICENSE
git checkout HEAD -- CHANGELOG.md
```

### Step 4: Add Simplified Documentation

Now copy the new simplified files we created:

```bash
# Replace package.json with minimal version
cp package-minimal.json package.json

# Replace README with minimal version
cp README-MINIMAL.md README.md

# Replace CLAUDE.md with minimal version
cp CLAUDE-MINIMAL.md CLAUDE.md

# Stage these changes
git add package.json README.md CLAUDE.md
```

### Step 5: Review Changes

```bash
# Check what files remain
git ls-files

# Review the changes
git status

# See the diff
git diff --staged
```

Expected output should show only the essential files:
```
durandal-mcp-server-v3.js
db-adapter.js
logger.js
errors.js
test-runner.js
mcp-db-client.js
db-discovery.js
db-migrate.js
assign-projects.js
update-checker.js
package.json
package-lock.json
.env.mcp-minimal
mcp-bundle.json
.gitignore
LICENSE
CHANGELOG.md
README.md
CLAUDE.md
```

### Step 6: Test Everything Works

```bash
# Install dependencies
npm install

# Run tests
npm test

# Should see output like:
# ✅ Database connection: OK
# ✅ Memory storage: OK
# ✅ Memory search: OK
# ✅ Context retrieval: OK
# ✅ Memory optimization: OK
# ✅ RAMR cache: OK
# ✅ All tests passed!
```

### Step 7: Commit the Changes

```bash
# Commit the minimal branch
git commit -m "Create minimal MCP server branch

- Removed all full application files (durandal.js, dev-assistant.js, etc.)
- Removed API key requirements
- Kept only essential MCP server components
- Updated documentation to reflect minimal setup
- Zero-config, API-key-free setup

Essential files:
- durandal-mcp-server-v3.js (main server)
- db-adapter.js (database)
- logger.js (logging)
- errors.js (error handling)
- test-runner.js (tests)
- Supporting utilities and docs"
```

### Step 8: Push to Remote (Optional)

```bash
# Push the new branch to GitHub
git push -u origin mcp-server-minimal
```

### Step 9: Create a GitHub Release (Optional)

1. Go to your GitHub repository
2. Click "Releases" → "Create a new release"
3. Select the `mcp-server-minimal` branch
4. Tag: `v3.2.5-minimal` or similar
5. Title: "Durandal MCP Server - Minimal Edition"
6. Description:
   ```markdown
   # Durandal MCP Server - Minimal Edition
   
   Zero-config persistent memory for Claude Code. **No API keys required!**
   
   This minimal branch contains only the MCP server components, perfect for:
   - Users who want a simple memory layer for Claude Code
   - Developers who want to build their own MCP servers
   - Anyone who doesn't need the full Durandal application
   
   ## What's Included
   - MCP server with 7 memory tools
   - SQLite-based persistent storage
   - RAMR caching system
   - Comprehensive logging and error handling
   - Built-in test suite
   - Zero dependencies beyond MCP SDK and SQLite
   
   ## What's NOT Included
   - Full Durandal application features
   - API key requirements
   - Complex configuration
   - Web UI
   - Advanced AI integrations
   
   ## Quick Start
   ```bash
   npm install -g durandal-mcp-server
   claude mcp add durandal-memory -- durandal-mcp
   ```
   
   See README.md for full documentation.
   ```

## ✅ Verification Checklist

After completing all steps, verify:

- [ ] Only essential files remain in `git ls-files`
- [ ] `npm test` passes all tests
- [ ] No references to API keys in code or docs
- [ ] README.md is simplified and accurate
- [ ] CLAUDE.md focuses only on MCP server development
- [ ] package.json has minimal dependencies (only MCP SDK + sqlite3)
- [ ] `.env.mcp-minimal` shows only optional config (no API keys)
- [ ] All documentation mentions "zero-config" and "no API keys"

## 🔄 Switching Between Branches

```bash
# Switch to minimal branch
git checkout mcp-server-minimal

# Switch back to full application
git checkout main

# Compare the branches
git diff main..mcp-server-minimal --stat
```

## 📊 File Count Comparison

**Before (main branch):**
- ~100+ files including full application
- Multiple API integrations
- Complex configuration required

**After (mcp-server-minimal branch):**
- ~15-20 files (just MCP server)
- Zero external API calls
- Zero configuration required

## 🎉 Success!

You now have a clean minimal branch that:
- ✅ Contains only MCP server code
- ✅ Requires no API keys
- ✅ Has zero configuration
- ✅ Works out of the box with Claude Code
- ✅ Is easy to understand and modify

Perfect for building your own MCP servers or keeping a lightweight memory layer for Claude Code!

## 🆘 Troubleshooting

**Problem: Too many files removed**
```bash
# Reset branch
git reset --hard origin/main
# Start over from Step 2
```

**Problem: Tests fail after cleanup**
```bash
# Check what files are missing
npm test

# Restore missing dependencies
git checkout main -- [missing-file]
```

**Problem: Git conflicts**
```bash
# Abort and start fresh
git merge --abort
git checkout main
git branch -D mcp-server-minimal
# Start over
```

## 📚 Next Steps

1. **Use the minimal server:** Test it with Claude Code
2. **Customize it:** Modify the code for your needs
3. **Build your own:** Use this as a template for new MCP servers
4. **Contribute:** Share improvements back to the community

---

**Enjoy your minimal, API-key-free MCP server!** 🚀
