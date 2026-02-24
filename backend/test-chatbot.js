// Quick test for chatbot logic
const chatbot = require('./src/chatbot-logic');

async function testChatbot() {
    console.log('🧪 Testing Chatbot Logic\n');
    
    const testMessages = [
        'list all vehicles',
        'how many vehicles',
        'help'
    ];
    
    for (const msg of testMessages) {
        console.log(`\n📝 User: "${msg}"`);
        console.log('─'.repeat(50));
        const response = await chatbot.processMessage(msg);
        console.log(response);
        console.log('─'.repeat(50));
    }
}

testChatbot().catch(console.error);
