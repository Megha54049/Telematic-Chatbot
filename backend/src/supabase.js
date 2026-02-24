// backend/src/supabase.js
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Validate environment variables
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.warn('⚠️  Supabase credentials not configured - using in-memory storage');
    console.warn('To enable Supabase: Update SUPABASE_URL and SUPABASE_SERVICE_KEY in .env file');
    // Don't exit - just return a dummy client
    module.exports = null;
} else {
    // Create Supabase client with service role key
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

    console.log('✅ Supabase client initialized');
    module.exports = supabase;
}
