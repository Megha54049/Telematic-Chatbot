// backend/src/index.js
const express = require('express');
const cors = require('cors');
// const supabase = require('./supabase'); // Disabled for now
const chatbotLogic = require('./chatbot-logic');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory storage (replace Supabase for testing)
const conversations = new Map();
const messages = new Map();

// Middleware
app.use(cors({
    origin: '*', // Allow all origins for testing
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger middleware
app.use((req, res, next) => {
    console.log(`📡 ${req.method} ${req.path}`, req.body || '');
    next();
});

// ==================== API ENDPOINTS ====================

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        time: new Date().toISOString(),
        service: 'telematics-chatbot',
        version: '1.0.0'
    });
});

// Test vehicle API endpoint
app.get('/api/vehicles', async (req, res) => {
    try {
        const telematicsAPI = require('./telematics-api');
        const result = await telematicsAPI.getAllVehicles();
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Search vehicles
app.get('/api/vehicles/search', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) {
            return res.status(400).json({ error: 'Search query required' });
        }
        
        const telematicsAPI = require('./telematics-api');
        const result = await telematicsAPI.searchVehicles(q);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get vehicle by ID
app.get('/api/vehicles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const telematicsAPI = require('./telematics-api');
        const result = await telematicsAPI.getVehicleById(id);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Clear cache
app.post('/api/cache/clear', (req, res) => {
    try {
        const telematicsAPI = require('./telematics-api');
        telematicsAPI.clearCache();
        res.json({ success: true, message: 'Cache cleared' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== CHAT ENDPOINTS ====================

// Send message (REST API)
app.post('/api/chat', async (req, res) => {
    try {
        const { message, userId = 'anonymous' } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }
        
        console.log(`💬 Chat from ${userId}: "${message}"`);
        
        // Create or get conversation (in-memory)
        let conversationId = req.body.conversationId;
        
        if (!conversationId) {
            conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            conversations.set(conversationId, {
                id: conversationId,
                user_id: userId,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
            messages.set(conversationId, []);
        }
        
        // Save user message
        const conversationMessages = messages.get(conversationId) || [];
        conversationMessages.push({
            id: `msg_${Date.now()}_user`,
            conversation_id: conversationId,
            role: 'user',
            content: message,
            created_at: new Date().toISOString()
        });
        
        // Get bot response
        const botResponse = await chatbotLogic.processMessage(message, conversationId);
        
        // Save bot response
        const botMsgId = `msg_${Date.now()}_bot`;
        conversationMessages.push({
            id: botMsgId,
            conversation_id: conversationId,
            role: 'assistant',
            content: botResponse,
            created_at: new Date().toISOString()
        });
        
        messages.set(conversationId, conversationMessages);
        
        // Update conversation timestamp
        const conv = conversations.get(conversationId);
        if (conv) {
            conv.updated_at = new Date().toISOString();
        }
        
        // Return response
        res.json({
            success: true,
            conversationId: conversationId,
            message: {
                id: botMsgId,
                content: botResponse,
                role: 'assistant',
                timestamp: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('❌ Chat error:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: 'Sorry, something went wrong. Please try again.'
        });
    }
});

// Get conversation history
app.get('/api/conversations/:conversationId/messages', async (req, res) => {
    try {
        const { conversationId } = req.params;
        
        const conversationMessages = messages.get(conversationId) || [];
        
        res.json({
            success: true,
            conversationId: conversationId,
            messages: conversationMessages,
            count: conversationMessages.length
        });
        
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

// Get user conversations
app.get('/api/users/:userId/conversations', async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Get all conversations for this user
        const userConversations = Array.from(conversations.values())
            .filter(conv => conv.user_id === userId)
            .map(conv => {
                const convMessages = messages.get(conv.id) || [];
                return {
                    ...conv,
                    messages: convMessages
                };
            })
            .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
        
        res.json({
            success: true,
            userId: userId,
            conversations: userConversations
        });
        
    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ error: 'Failed to fetch conversations' });
    }
});

// ==================== WEBHOOK (for Supabase) ====================
// Commented out - not needed without Supabase
/*
app.post('/webhook/message', async (req, res) => {
    try {
        const { type, table, record } = req.body;
        
        console.log('🔔 Webhook received:', { type, table, recordId: record?.id });
        
        // Only process new user messages
        if (type === 'INSERT' && table === 'messages' && record.role === 'user') {
            console.log('🤖 Processing new user message...');
            
            // Get bot response
            const botResponse = await chatbotLogic.processMessage(
                record.content,
                record.conversation_id
            );
            
            // Save bot response
            const { error } = await supabase
                .from('messages')
                .insert({
                    conversation_id: record.conversation_id,
                    role: 'assistant',
                    content: botResponse,
                    metadata: {
                        triggered_by: record.id,
                        timestamp: new Date().toISOString()
                    }
                });
            
            if (error) {
                console.error('Error saving webhook response:', error);
                return res.status(500).json({ error: 'Failed to save response' });
            }
            
            console.log('✅ Bot response saved');
        }
        
        res.json({ received: true });
        
    } catch (error) {
        console.error('❌ Webhook error:', error);
        res.status(500).json({ error: error.message });
    }
});
*/

// ==================== STATIC FILES (for frontend) ====================

// Serve frontend files (if needed)
app.use(express.static('../frontend'));

// ==================== START SERVER ====================

app.listen(PORT, () => {
    console.log('\n' + '='.repeat(50));
    console.log('🚀 TELEMATICS CHATBOT SERVER');
    console.log('='.repeat(50));
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`💚 Health: http://localhost:${PORT}/health`);
    console.log(`🚛 Vehicles: http://localhost:${PORT}/api/vehicles`);
    console.log(`💬 Chat API: POST http://localhost:${PORT}/api/chat`);
    console.log('='.repeat(50) + '\n');
});
