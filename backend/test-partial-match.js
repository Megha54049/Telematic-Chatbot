// Test partial vehicle registration matching
const chatbot = require('./src/chatbot-logic');

async function testPartialMatch() {
    console.log('🧪 Testing Partial Registration Match\n');
    
    const testQueries = [
        'where is RJ14GQ8341',  // Without "Nigrani"
        'status of RJ14GQ8341',
        'where is RJ14GQ8341Nigrani',  // Full registration
        'location of DL1MA',  // Partial
        'where is DL1MA8648'  // Full
    ];
    
    for (const query of testQueries) {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`📝 Query: "${query}"`);
        console.log('═'.repeat(70));
        const response = await chatbot.processMessage(query);
        console.log(response);
        await new Promise(resolve => setTimeout(resolve, 300));
    }
    
    console.log('\n' + '═'.repeat(70));
    console.log('✅ Test complete!');
}

testPartialMatch().catch(console.error);
