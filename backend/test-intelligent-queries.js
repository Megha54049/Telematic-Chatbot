// Test intelligent question answering
const chatbot = require('./src/chatbot-logic');

async function testIntelligentQueries() {
    console.log('🧪 Testing Intelligent Question Answering\n');
    
    const testQueries = [
        'what is the fuel level of RJ14GQ8341?',
        'how many vehicles are running?',
        'show me stopped vehicles',
        'which vehicles have ignition on?',
        'what is the speed of DL1MA8648?',
        'who is driving RJ14GN8845?',
        'where is RJ14GQ8341?'
    ];
    
    for (const query of testQueries) {
        console.log(`\n${'═'.repeat(75)}`);
        console.log(`📝 Query: "${query}"`);
        console.log('═'.repeat(75));
        const response = await chatbot.processMessage(query);
        console.log(response);
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('\n' + '═'.repeat(75));
    console.log('✅ All tests complete!');
    console.log('═'.repeat(75));
}

testIntelligentQueries().catch(console.error);
