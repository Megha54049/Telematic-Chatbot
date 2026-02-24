// Test elock query specifically
const chatbot = require('./src/chatbot-logic');

async function testElockQuery() {
    console.log('🧪 Testing Elock Query\n');
    
    const testCases = [
        'what is the elock of RJ14GQ8955Nigrani',
        'What is the Elock of RJ14GQ8955Nigrani',
        'elock of RJ14GQ8955',
        'show elock RJ14GQ8955Nigrani'
    ];
    
    for (const query of testCases) {
        console.log(`\n📝 Query: "${query}"`);
        console.log('─'.repeat(60));
        
        try {
            const response = await chatbot.processMessage(query);
            console.log(response);
            console.log('─'.repeat(60));
        } catch (error) {
            console.error('❌ Error:', error.message);
        }
    }
}

testElockQuery().catch(console.error);
