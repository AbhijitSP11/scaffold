const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function insertSave(userId, saveData) {
  const { data, error } = await supabase
    .from('saves')
    .insert({
      user_id: userId,
      url: saveData.url,
      title: saveData.title,
      summary: saveData.summary,
      tags: saveData.tags,
      platform: saveData.platform,
      content_snapshot: saveData.contentSnapshot,
      read_time: saveData.readTime,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function getSavesByUser(userId) {
  const { data, error } = await supabase
    .from('saves')
    .select('*')
    .eq('user_id', userId)
    .order('saved_at', { ascending: false });

  if (error) throw error;
  return data;
}

async function deleteSave(saveId, userId) {
  const { error } = await supabase
    .from('saves')
    .delete()
    .eq('id', saveId)
    .eq('user_id', userId);

  if (error) throw error;
}

async function searchSaves(userId, query) {
  // Phase 1: keyword search — title ILIKE %q% OR summary ILIKE %q% OR tags @> ARRAY[q]
  const { data, error } = await supabase
    .from('saves')
    .select('*')
    .eq('user_id', userId)
    .or(`title.ilike.%${query}%,summary.ilike.%${query}%,tags.cs.{${query}}`)
    .order('saved_at', { ascending: false });

  if (error) throw error;
  return data;
}

// Returns 50 most recent saves from last 30 days (for digest)
async function getRecentDigestSaves(userId) {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const { data, error } = await supabase
    .from('saves')
    .select('id, title, summary, tags, saved_at')
    .eq('user_id', userId)
    .gte('saved_at', since.toISOString())
    .order('saved_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data;
}

// Returns 100 oldest unread saves older than 14 days (candidates for digest)
async function getOlderUnreadSaves(userId) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 14);

  const { data, error } = await supabase
    .from('saves')
    .select('id, title, summary, tags, saved_at')
    .eq('user_id', userId)
    .eq('is_read', false)
    .lte('saved_at', cutoff.toISOString())
    .order('saved_at', { ascending: true })
    .limit(100);

  if (error) throw error;
  return data;
}

// Fetch full save records by IDs
async function getSavesByIds(ids, userId) {
  if (!ids || ids.length === 0) return [];

  const { data, error } = await supabase
    .from('saves')
    .select('*')
    .in('id', ids)
    .eq('user_id', userId);

  if (error) throw error;
  return data;
}

// Used for semantic search (get all saves sorted by recency)
async function getRecentSaves(userId, days = 7) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from('saves')
    .select('*')
    .eq('user_id', userId)
    .gte('saved_at', since.toISOString())
    .order('saved_at', { ascending: false });

  if (error) throw error;
  return data;
}

module.exports = {
  insertSave,
  getSavesByUser,
  deleteSave,
  searchSaves,
  getRecentDigestSaves,
  getOlderUnreadSaves,
  getSavesByIds,
  getRecentSaves,
};
