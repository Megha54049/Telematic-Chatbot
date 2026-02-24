// frontend/app.js

// ==================== CONFIGURATION ====================
const API_BASE_URL = 'http://localhost:3000'; // Change this when deployed
let currentConversationId = null;
let userId = 'user-' + Math.random().toString(36).substr(2, 9);

// DOM Elements
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const conversationsList = document.getElementById('conversationsList');
const connectionStatus = document.getElementById('connectionStatus');
const userIdElement = document.getElementById('userId');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    userIdElement.textContent = userId;
    loadConversations();
    checkConnection();
});

// ==================== CONNECTION CHECK ====================
async function checkConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        
        if (data.status === 'healthy') {
            connectionStatus.textContent = 'Connected';
            connectionStatus.style.color = '#10b981';
        } else {
            throw new Error('Not healthy');
        }
    } catch (error) {
        connectionStatus.textContent = 'Disconnected';
        connectionStatus.style.color = '#ef4444';
        console.error('Connection error:', error);
    }
}

// ==================== SEND MESSAGE ====================
async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message) return;
    
    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    
    // Disable send button
    sendButton.disabled = true;
    
    // Add user message to UI
    addMessageToUI(message, 'user');
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        // Send to backend
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: message,
                userId: userId,
                conversationId: currentConversationId
            })
        });
        
        const data = await response.json();
        
        // Remove typing indicator
        removeTypingIndicator();
        
        if (data.success) {
            // Save conversation ID
            currentConversationId = data.conversationId;
            
            // Add bot response to UI
            addMessageToUI(data.message.content, 'assistant', data.message.timestamp);
            
            // Refresh conversations list
            loadConversations();
        } else {
            addMessageToUI('Sorry, something went wrong. Please try again.', 'assistant');
        }
        
    } catch (error) {
        removeTypingIndicator();
        addMessageToUI('Connection error. Please check if the server is running.', 'assistant');
        console.error('Send error:', error);
    } finally {
        sendButton.disabled = false;
        messageInput.focus();
    }
}

// ==================== UI FUNCTIONS ====================

function addMessageToUI(text, role, timestamp = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const time = timestamp ? new Date(timestamp).toLocaleTimeString() : new Date().toLocaleTimeString();
    
    messageDiv.innerHTML = `
        <div class="message-avatar">${role === 'user' ? '👤' : '🤖'}</div>
        <div class="message-content">
            <div class="message-sender">${role === 'user' ? 'You' : 'Fleet Assistant'}</div>
            <div class="message-text">${formatMessage(text)}</div>
            <div class="message-time">${time}</div>
        </div>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatMessage(text) {
    // Convert markdown-style bold to HTML
    text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert line breaks to <br>
    text = text.replace(/\n/g, '<br>');
    
    // Convert URLs to links
    text = text.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
    
    return text;
}

function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'message assistant';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = `
        <div class="message-avatar">🤖</div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    messagesContainer.appendChild(indicator);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// ==================== CONVERSATIONS ====================

async function loadConversations() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/users/${userId}/conversations`);
        const data = await response.json();
        
        if (data.success) {
            displayConversations(data.conversations);
        }
    } catch (error) {
        console.error('Error loading conversations:', error);
    }
}

function displayConversations(conversations) {
    if (!conversations || conversations.length === 0) {
        conversationsList.innerHTML = `
            <h3>Recent Chats</h3>
            <div class="no-conversations">No conversations yet</div>
        `;
        return;
    }
    
    let html = '<h3>Recent Chats</h3>';
    
    conversations.slice(0, 5).forEach(conv => {
        const date = new Date(conv.created_at).toLocaleDateString();
        const preview = conv.messages && conv.messages[0] ? 
            conv.messages[0].content.substring(0, 30) + '...' : 
            'New conversation';
        
        html += `
            <div class="conversation-item ${conv.id === currentConversationId ? 'active' : ''}" 
                 onclick="loadConversation('${conv.id}')">
                <div>💬 ${preview}</div>
                <div class="conversation-time">${date}</div>
            </div>
        `;
    });
    
    conversationsList.innerHTML = html;
}

async function loadConversation(conversationId) {
    currentConversationId = conversationId;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/conversations/${conversationId}/messages`);
        const data = await response.json();
        
        if (data.success) {
            // Clear messages
            messagesContainer.innerHTML = '';
            
            // Add all messages
            data.messages.forEach(msg => {
                addMessageToUI(msg.content, msg.role, msg.created_at);
            });
            
            // Update active state in sidebar
            loadConversations();
        }
    } catch (error) {
        console.error('Error loading conversation:', error);
    }
}

// ==================== NEW CHAT ====================

function newChat() {
    currentConversationId = null;
    messagesContainer.innerHTML = `
        <div class="message assistant">
            <div class="message-avatar">🤖</div>
            <div class="message-content">
                <div class="message-sender">Fleet Assistant</div>
                <div class="message-text">
                    Hello! I'm your telematics assistant. I can help you with:
                    <br><br>
                    • List all vehicles in your fleet<br>
                    • Check vehicle status (e.g., "status of truck 123")<br>
                    • Find vehicle location (e.g., "where is vehicle 123")<br>
                    • Search for vehicles<br>
                    • Fleet statistics<br>
                    <br>
                    What would you like to know?
                </div>
                <div class="message-time">Just now</div>
            </div>
        </div>
    `;
    
    // Refresh conversations list
    loadConversations();
}

// ==================== SUGGESTIONS ====================

function suggestCommand(command) {
    messageInput.value = command;
    messageInput.style.height = 'auto';
    messageInput.style.height = messageInput.scrollHeight + 'px';
    messageInput.focus();
}

// ==================== INPUT HANDLING ====================

function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
    
    // Auto-resize textarea
    setTimeout(() => {
        messageInput.style.height = 'auto';
        messageInput.style.height = messageInput.scrollHeight + 'px';
    }, 0);
}

// ==================== PERIODIC CHECKS ====================

// Check connection every 30 seconds
setInterval(checkConnection, 30000);

// Load conversations every minute
setInterval(loadConversations, 60000);
