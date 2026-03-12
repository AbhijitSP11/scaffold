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
  const { data, error } = await supabase
    .from('saves')
    .select('*')
    .eq('user_id', userId)
    .or(`title.ilike.%${query}%,summary.ilike.%${query}%,content_snapshot.ilike.%${query}%`)
    .order('saved_at', { ascending: false });

  if (error) throw error;
  return data;
}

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

module.exports = { insertSave, getSavesByUser, deleteSave, searchSaves, getRecentSaves };
