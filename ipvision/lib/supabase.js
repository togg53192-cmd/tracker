const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://gfuxyjxstubiwdkbejhl.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdmdXh5anhzdHViaXdka2JlamhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyNDEwMzMsImV4cCI6MjA5MzgxNzAzM30.gsEgN__1VNWrXlwSydhqeWyOm3fnPOwF_CQIZR_Egzc';

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = { supabase };
