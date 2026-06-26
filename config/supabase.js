const { createClient } = require('@supabase/supabase-js');

function mockQuery() {
  const chain = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => Promise.resolve({ data: [] }),
    single: () => Promise.resolve({ data: null }),
    insert: () => chain,
    update: () => chain,
    delete: () => chain,
    then: (resolve) => resolve({ data: null }),
  };
  return chain;
}

const hasSupabase = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY;

const supabase = hasSupabase
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY)
  : {
      from: () => mockQuery(),
      isMock: true,
    };

if (!hasSupabase) {
  console.warn('⚠️  Supabase running in mock mode (no SUPABASE_URL/SUPABASE_SERVICE_KEY set)');
}

module.exports = supabase;
