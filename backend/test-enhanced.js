// Test enhanced chatbot with rich vehicle data
const chatbot = require('./src/chatbot-logic');

async function testEnhancedChatbot() {
    console.log('🧪 Testing Enhanced Chatbot\n');
    
    const testMessages = [
        'status of RJ14GQ8341Nigrani',
        'where is DL1MA8648',
        'search for RJ14'
    ];
    
    for (const msg of testMessages) {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`📝 User: "${msg}"`);
        console.log('═'.repeat(70));
        const response = await chatbot.processMessage(msg);
        console.log(response);
        await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    console.log('\n' + '═'.repeat(70));
    console.log('✅ Tests complete!');
    console.log('═'.repeat(70));
}

testEnhancedChatbot().catch(console.error);
