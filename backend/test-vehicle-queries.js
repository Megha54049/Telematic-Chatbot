// Test specific vehicle queries
const chatbot = require('./src/chatbot-logic');

async function testVehicleQueries() {
    console.log('🧪 Testing Vehicle-Specific Queries\n');
    
    const testMessages = [
        'search RJ14GN8845',
        'status of RJ14GN8845Nigrani',
        'search for DL1MA'
    ];
    
    for (const msg of testMessages) {
        console.log(`\n📝 User: "${msg}"`);
        console.log('─'.repeat(60));
        const response = await chatbot.processMessage(msg);
        console.log(response);
        console.log('─'.repeat(60));
        await new Promise(resolve => setTimeout(resolve, 500)); // Small delay
    }
}

testVehicleQueries().catch(console.error);
