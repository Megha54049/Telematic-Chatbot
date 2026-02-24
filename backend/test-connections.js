// test-connections.js
require('dotenv').config();
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

console.log('\n' + '='.repeat(60));
console.log('🔍 TESTING ALL CONNECTIONS');
console.log('='.repeat(60) + '\n');

// Test 1: Telematics API
async function testTelematicsAPI() {
    console.log('📡 TEST 1: Telematics API Connection');
    console.log('URL:', process.env.TELEMATICS_API_URL);
    console.log('Token:', process.env.TELEMATICS_API_TOKEN);
    console.log('UserID:', process.env.TELEMATICS_USERID);
    
    try {
        const url = `${process.env.TELEMATICS_API_URL}/trackingDashboard/getListVehiclesmob?token=${process.env.TELEMATICS_API_TOKEN}&userid=${process.env.TELEMATICS_USERID}&puserid=1&mode=`;
        
        console.log('⏳ Calling API...');
        const response = await axios.get(url, { timeout: 15000 });
        
        // Check if response has data
        if (response.data && response.data.data) {
            const vehicleCount = Array.isArray(response.data.data) 
                ? response.data.data.length 
                : Object.keys(response.data.data).length;
            
            console.log('✅ SUCCESS: Telematics API is working!');
            console.log(`📊 Found ${vehicleCount} vehicles`);
            
            // Show first vehicle as sample
            const vehicles = Array.isArray(response.data.data) 
                ? response.data.data 
                : Object.values(response.data.data);
            
            if (vehicles.length > 0) {
                const sample = vehicles[0];
                console.log('\n📋 Sample Vehicle Data:');
                console.log(`   Registration: ${sample.vehReg || 'N/A'}`);
                console.log(`   Status: ${sample.gpsDtl?.latLngDtl?.gpstime || 'N/A'}`);
                console.log(`   Location: ${sample.gpsDtl?.latLngDtl?.addr?.substring(0, 50) || 'N/A'}...`);
            }
        } else {
            console.log('⚠️  API responded but data format is unexpected');
            console.log('Response:', JSON.stringify(response.data).substring(0, 200));
        }
        
        return true;
    } catch (error) {
        console.log('❌ FAILED: Cannot connect to Telematics API');
        console.log('Error:', error.message);
        if (error.response) {
            console.log('Status:', error.response.status);
            console.log('Response:', error.response.data);
        }
        return false;
    }
}

// Test 2: Supabase Connection
async function testSupabase() {
    console.log('\n' + '-'.repeat(60));
    console.log('📡 TEST 2: Supabase Database Connection');
    console.log('URL:', process.env.SUPABASE_URL);
    console.log('Service Key:', process.env.SUPABASE_SERVICE_KEY ? '***' + process.env.SUPABASE_SERVICE_KEY.slice(-10) : 'NOT SET');
    
    try {
        if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
            console.log('⚠️  Supabase credentials not configured');
            console.log('💡 This is OK - the app works with in-memory storage');
            return false;
        }
        
        const supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_SERVICE_KEY,
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false
                }
            }
        );
        
        console.log('⏳ Testing database connection...');
        
        // Try to query a table (will fail if credentials are invalid)
        const { data, error } = await supabase
            .from('conversations')
            .select('count')
            .limit(1);
        
        if (error) {
            console.log('❌ FAILED: Supabase connection failed');
            console.log('Error:', error.message);
            console.log('Hint:', error.hint || 'Check your credentials');
            
            // Check if it's an invalid API key error
            if (error.message.includes('Invalid API key')) {
                console.log('\n⚠️  ISSUE: The Supabase credentials in .env are invalid/placeholder');
                console.log('');
                console.log('📝 TO FIX:');
                console.log('   1. Go to: https://app.supabase.com/');
                console.log('   2. Log in and select your project');
                console.log('   3. Go to Settings → API');
                console.log('   4. Copy your REAL credentials:');
                console.log('      - Project URL');
                console.log('      - service_role secret key');
                console.log('   5. Update the .env file with actual values');
                console.log('');
                console.log('💡 OR: Keep using in-memory storage (current setup works!)');
            }
            
            return false;
        }
        
        console.log('✅ SUCCESS: Supabase is connected!');
        console.log('📊 Database is accessible');
        return true;
        
    } catch (error) {
        console.log('❌ FAILED: Supabase connection error');
        console.log('Error:', error.message);
        return false;
    }
}

// Run all tests
async function runTests() {
    try {
        const telematicsOk = await testTelematicsAPI();
        const supabaseOk = await testSupabase();
        
        console.log('\n' + '='.repeat(60));
        console.log('📊 SUMMARY');
        console.log('='.repeat(60));
        console.log(`Telematics API: ${telematicsOk ? '✅ Working' : '❌ Not Working'}`);
        console.log(`Supabase DB:    ${supabaseOk ? '✅ Connected' : '⚠️  Not Connected (using in-memory)'}`);
        console.log('='.repeat(60) + '\n');
        
        if (telematicsOk && !supabaseOk) {
            console.log('✅ GOOD NEWS: Your chatbot works!');
            console.log('   - Vehicle data from API: ✅ Working');
            console.log('   - Chat storage: Using in-memory (temporary)');
            console.log('   - To enable permanent chat history: Configure Supabase');
        } else if (telematicsOk && supabaseOk) {
            console.log('🎉 PERFECT: Everything is connected!');
        } else if (!telematicsOk) {
            console.log('⚠️  WARNING: Cannot access vehicle data');
        }
        
    } catch (error) {
        console.error('Error running tests:', error);
    }
}

runTests();
