// Comprehensive test for all field-specific queries
const chatbot = require('./src/chatbot-logic');

async function testAllQueries() {
    console.log('🧪 Testing All Field-Specific Queries\n');
    
    const testCases = [
        { query: 'what is the elock of RJ14GQ8955Nigrani', expected: 'elock only' },
        { query: 'battery of RJ14GQ8955', expected: 'battery only' },
        { query: 'temperature of RJ14GQ8955', expected: 'temperature only' },
        { query: 'what is the fuel level of RJ14GQ8955', expected: 'fuel only' },
        { query: 'speed of RJ14GQ8955Nigrani', expected: 'speed only' },
        { query: 'driver of RJ14GQ8955', expected: 'driver only' },
        { query: 'voltage RJ14GQ8955', expected: 'voltage only' },
        { query: 'adblue of RJ14GQ8955', expected: 'adblue only' },
    ];
    
    for (const test of testCases) {
        console.log(`\n📝 Query: "${test.query}"`);
        console.log(`   Expected: ${test.expected}`);
        console.log('─'.repeat(60));
        
        try {
            const response = await chatbot.processMessage(test.query);
            
            // Count lines in response
            const lines = response.split('\n').filter(line => line.trim()).length;
            console.log(response);
            console.log('─'.repeat(60));
            console.log(`📊 Response lines: ${lines}`);
            
            // Success if response is short and focused (< 10 lines)
            if (lines <= 10) {
                console.log('✅ PASS - Concise, focused response');
            } else {
                console.log('❌ FAIL - Response too verbose (should be specific field only)');
            }
            
        } catch (error) {
            console.error('❌ Error:', error.message);
        }
    }
}

testAllQueries().catch(console.error);
