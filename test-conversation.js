// Quick test to check conversation storage
const MCPDatabaseClient = require('./mcp-db-client');

async function test() {
    console.log('Testing conversation storage...\n');
    
    const db = new MCPDatabaseClient();
    
    // Wait for initialization
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test 1: Check if conversations table exists
    try {
        const result = await db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='conversations'");
        console.log('✓ Conversations table check:', result.rows.length > 0 ? 'EXISTS' : 'NOT FOUND');
        console.log('  Tables found:', result.rows);
    } catch (e) {
        console.log('✗ Error checking table:', e.message);
    }
    
    // Test 2: Try to store a simple conversation
    try {
        console.log('\nTesting storeConversation...');
        const result = await db.storeConversation({
            title: 'Test Conversation',
            summary: 'Testing',
            tags: ['test'],
            project: 'test',
            turns: [
                { role: 'user', content: 'Hello' },
                { role: 'assistant', content: 'Hi there!' }
            ]
        });
        console.log('✓ Store conversation result:', result);
    } catch (e) {
        console.log('✗ Store conversation error:', e.message);
        console.log('  Stack:', e.stack);
    }
    
    await db.close();
}

test().catch(console.error);
