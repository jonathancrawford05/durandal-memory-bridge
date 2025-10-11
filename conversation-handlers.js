/**
 * Conversation Handler Methods for Durandal MCP Server
 * 
 * These methods handle the new conversation storage and retrieval tools
 */

const {
    ValidationError,
    DatabaseError
} = require('./errors');

/**
 * Handle store_conversation tool
 */
async function handleStoreConversation(args, requestId) {
    this.logger.processing('Processing store_conversation request from Claude');

    // Validate input
    if (!args.turns || !Array.isArray(args.turns) || args.turns.length === 0) {
        throw new ValidationError('Turns must be a non-empty array', 'turns', args.turns);
    }

    // Validate each turn
    for (let i = 0; i < args.turns.length; i++) {
        const turn = args.turns[i];
        if (!turn.role || !['user', 'assistant'].includes(turn.role)) {
            throw new ValidationError(`Invalid role in turn ${i}`, `turns[${i}].role`, turn.role);
        }
        if (!turn.content || typeof turn.content !== 'string') {
            throw new ValidationError(`Invalid content in turn ${i}`, `turns[${i}].content`, turn.content);
        }
    }

    this.logger.substep(`Storing conversation with ${args.turns.length} turns`);

    // Prepare conversation object
    const conversation = {
        title: args.title || this.generateConversationTitle(args.turns),
        summary: args.summary || '',
        tags: args.tags || [],
        project: args.project || 'default',
        turns: args.turns,
        metadata: args.metadata || {}
    };

    // Store using database client
    const result = await this.db.storeConversation(conversation);

    if (!result.success) {
        throw new DatabaseError('Failed to store conversation', 'store', new Error(result.error));
    }

    this.logger.success(`Conversation stored (id: ${result.conversation_id})`, {
        requestId,
        conversationId: result.conversation_id,
        turnCount: result.turn_count,
        codeBlocks: result.code_block_count
    });

    return {
        content: [{
            type: 'text',
            text: `✅ **Conversation Stored Successfully**\n\n` +
                  `**ID:** \`${result.conversation_id}\`\n` +
                  `**Title:** ${conversation.title}\n` +
                  `**Turns:** ${result.turn_count} exchanges\n` +
                  `**Code Blocks:** ${result.code_block_count} snippets\n` +
                  `**Languages:** ${result.languages.join(', ') || 'None'}\n` +
                  `**Project:** ${conversation.project}\n` +
                  `**Tags:** ${conversation.tags.join(', ') || 'None'}\n\n` +
                  `💡 **Tip:** Use \`retrieve_conversation('${result.conversation_id}')\` to restore full context later.`
        }]
    };
}

/**
 * Handle retrieve_conversation tool
 */
async function handleRetrieveConversation(args, requestId) {
    this.logger.processing('Processing retrieve_conversation request from Claude');

    if (!args.conversation_id) {
        throw new ValidationError('Conversation ID is required', 'conversation_id', args.conversation_id);
    }

    this.logger.substep(`Retrieving conversation: ${args.conversation_id}`);

    const result = await this.db.retrieveConversation(args.conversation_id);

    if (!result.success) {
        return {
            content: [{
                type: 'text',
                text: `❌ **Conversation Not Found**\n\nID: \`${args.conversation_id}\`\n\nUse \`search_conversations\` to find available conversations.`
            }]
        };
    }

    const conv = result.conversation;
    this.logger.success(`Conversation retrieved (${conv.turns.length} turns)`, {
        requestId,
        conversationId: args.conversation_id,
        turnCount: conv.turns.length
    });

    // Format conversation for display
    let output = `📚 **Conversation: ${conv.title}**\n\n`;
    output += `**ID:** \`${conv.id}\`\n`;
    output += `**Created:** ${conv.created_at}\n`;
    output += `**Summary:** ${conv.summary || 'None'}\n`;
    output += `**Tags:** ${conv.tags.join(', ') || 'None'}\n`;
    output += `**Project:** ${conv.project || 'default'}\n`;
    output += `**Turns:** ${conv.turn_count}\n`;
    output += `**Code Blocks:** ${conv.code_block_count}\n`;
    output += `**Languages:** ${conv.languages.join(', ') || 'None'}\n\n`;
    output += `---\n\n`;

    // Show each turn
    for (const turn of conv.turns) {
        const icon = turn.role === 'user' ? '👤' : '🤖';
        output += `${icon} **${turn.role.charAt(0).toUpperCase() + turn.role.slice(1)}** (Turn ${turn.turn_number}):\n`;
        output += `${turn.content}\n\n`;

        // Show code blocks if any
        if (turn.code_blocks && turn.code_blocks.length > 0) {
            for (const block of turn.code_blocks) {
                output += `\`\`\`${block.language}\n${block.code}\n\`\`\`\n\n`;
            }
        }

        output += `---\n\n`;
    }

    return {
        content: [{
            type: 'text',
            text: output
        }]
    };
}

/**
 * Handle search_conversations tool
 */
async function handleSearchConversations(args, requestId) {
    this.logger.processing('Processing search_conversations request from Claude');

    this.logger.substep('Searching conversations');

    const results = await this.db.searchConversations({
        query: args.query,
        tags: args.tags,
        project: args.project,
        language: args.language,
        limit: args.limit || 10
    });

    this.logger.success(`Found ${results.length} conversations`, {
        requestId,
        query: args.query,
        resultsCount: results.length
    });

    if (results.length === 0) {
        return {
            content: [{
                type: 'text',
                text: '🔍 **No Conversations Found**\n\nTry different search terms or check your filters.'
            }]
        };
    }

    // Format results
    let output = `🔍 **Found ${results.length} Conversation(s)**\n\n`;

    for (let i = 0; i < results.length; i++) {
        const conv = results[i];
        output += `**${i + 1}. ${conv.title}**\n`;
        output += `   **ID:** \`${conv.id}\`\n`;
        output += `   **Created:** ${conv.created_at}\n`;
        output += `   **Summary:** ${conv.summary || 'None'}\n`;
        output += `   **Tags:** ${conv.tags.join(', ') || 'None'}\n`;
        output += `   **Turns:** ${conv.turn_count} | **Code:** ${conv.code_block_count} blocks\n`;
        output += `   **Languages:** ${conv.languages.join(', ') || 'None'}\n\n`;
    }

    output += `\n💡 **Tip:** Use \`retrieve_conversation('ID')\` to view full conversation.`;

    return {
        content: [{
            type: 'text',
            text: output
        }]
    };
}

/**
 * Handle get_conversation_summary tool
 */
async function handleGetConversationSummary(args, requestId) {
    this.logger.processing('Processing get_conversation_summary request from Claude');

    if (!args.conversation_id) {
        throw new ValidationError('Conversation ID is required', 'conversation_id', args.conversation_id);
    }

    const summary = await this.db.getConversationSummary(args.conversation_id);

    if (!summary) {
        return {
            content: [{
                type: 'text',
                text: `❌ **Conversation Not Found**\n\nID: \`${args.conversation_id}\``
            }]
        };
    }

    this.logger.success('Summary retrieved', { requestId, conversationId: args.conversation_id });

    let output = `📊 **Conversation Summary**\n\n`;
    output += `**Title:** ${summary.title}\n`;
    output += `**ID:** \`${summary.id}\`\n`;
    output += `**Created:** ${summary.created_at}\n`;
    output += `**Last Updated:** ${summary.updated_at}\n`;
    output += `**Summary:** ${summary.summary || 'None'}\n`;
    output += `**Tags:** ${summary.tags.join(', ') || 'None'}\n`;
    output += `**Project:** ${summary.project || 'default'}\n\n`;
    output += `**Statistics:**\n`;
    output += `- Total Turns: ${summary.turn_count}\n`;
    output += `- Code Blocks: ${summary.code_block_count}\n`;
    output += `- Languages: ${summary.languages.join(', ') || 'None'}\n\n`;
    output += `💡 Use \`retrieve_conversation('${summary.id}')\` to view full content.`;

    return {
        content: [{
            type: 'text',
            text: output
        }]
    };
}

/**
 * Handle extract_code_from_conversation tool
 */
async function handleExtractCode(args, requestId) {
    this.logger.processing('Processing extract_code_from_conversation request from Claude');

    if (!args.conversation_id) {
        throw new ValidationError('Conversation ID is required', 'conversation_id', args.conversation_id);
    }

    this.logger.substep(`Extracting code from: ${args.conversation_id}`);

    const result = await this.db.extractCodeFromConversation(
        args.conversation_id,
        args.language
    );

    if (!result.success) {
        return {
            content: [{
                type: 'text',
                text: `❌ **Error:** ${result.error}`
            }]
        };
    }

    if (result.total_blocks === 0) {
        return {
            content: [{
                type: 'text',
                text: `🔍 **No Code Blocks Found**\n\nConversation ID: \`${args.conversation_id}\`${args.language ? `\nLanguage filter: ${args.language}` : ''}`
            }]
        };
    }

    this.logger.success(`Extracted ${result.total_blocks} code blocks`, {
        requestId,
        conversationId: args.conversation_id,
        totalBlocks: result.total_blocks
    });

    // Format code blocks
    let output = `💻 **Extracted Code Blocks**\n\n`;
    output += `**Conversation:** \`${args.conversation_id}\`\n`;
    output += `**Total Blocks:** ${result.total_blocks}\n\n`;

    for (const [language, blocks] of Object.entries(result.code_blocks)) {
        output += `## ${language.toUpperCase()}\n\n`;
        
        blocks.forEach((block, index) => {
            output += `**Block ${index + 1}** (Turn ${block.turn_number}):\n`;
            output += `\`\`\`${language}\n${block.code}\n\`\`\`\n\n`;
        });
    }

    return {
        content: [{
            type: 'text',
            text: output
        }]
    };
}

/**
 * Generate a title for a conversation based on first turn
 */
function generateConversationTitle(turns) {
    if (turns.length === 0) return 'Untitled Conversation';
    
    const firstUserTurn = turns.find(t => t.role === 'user');
    if (!firstUserTurn) return 'Untitled Conversation';
    
    // Get first 50 characters of first user message
    let title = firstUserTurn.content.substring(0, 50);
    if (firstUserTurn.content.length > 50) {
        title += '...';
    }
    
    return title;
}

module.exports = {
    handleStoreConversation,
    handleRetrieveConversation,
    handleSearchConversations,
    handleGetConversationSummary,
    handleExtractCode,
    generateConversationTitle
};
