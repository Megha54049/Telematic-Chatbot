// backend/test-connection.js
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

console.log('\n🔍 TESTING SUPABASE CONNECTION\n');

// Check environment variables
console.log('📋 Configuration:');
console.log(`URL: ${process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing'}`);
console.log(`Service Key: ${process.env.SUPABASE_SERVICE_KEY ? '✅ Set' : '❌ Missing'}`);
console.log('');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY
);

async function runTests() {
    
    // Test 1: Create conversation
    console.log('📝 Test 1: Creating conversation...');
    const { data: conv, error: convError } = await supabase
        .from('conversations')
        .insert({ user_id: 'test-user-' + Date.now() })
        .select();
    
    if (convError) {
        console.log('❌ Failed:', convError.message);
        return;
    }
    console.log('✅ Conversation created:', conv[0].id);
    
    // Test 2: Create message
    console.log('\n📝 Test 2: Creating message...');
    const { data: msg, error: msgError } = await supabase
        .from('messages')
        .insert({
            conversation_id: conv[0].id,
            role: 'user',
            content: 'Hello, this is a test message'
        })
        .select();
    
    if (msgError) {
        console.log('❌ Failed:', msgError.message);
        return;
    }
    console.log('✅ Message created:', msg[0].id);
    
    // Test 3: Read messages
    console.log('\n📝 Test 3: Reading messages...');
    const { data: messages, error: readError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conv[0].id);
    
    if (readError) {
        console.log('❌ Failed:', readError.message);
        return;
    }
    console.log(`✅ Found ${messages.length} message(s)`);
    
    console.log('\n🎉 ALL TESTS PASSED! Your Supabase is configured correctly.\n');
    console.log('Next steps:');
    console.log('1. Run "npm start" to start the server');
    console.log('2. Open http://localhost:3000 in your browser');
    console.log('3. Start chatting with your bot!\n');
}

runTests().catch(console.error);
