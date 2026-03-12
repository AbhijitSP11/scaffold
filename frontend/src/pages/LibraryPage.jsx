import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { signOut } from '../lib/supabase';
import { fetchSaves, deleteSave, searchSaves } from '../lib/api';
import SaveCard from '../components/SaveCard';
import SearchBar from '../components/SearchBar';

export default function LibraryPage({ session }) {
  const token = session.access_token;
  const [saves, setSaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const loadSaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSaves(token);
      setSaves(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadSaves();
  }, [loadSaves]);

  async function handleSearch(q, mode) {
    if (!q.trim()) {
      return loadSaves();
    }
    setSearching(true);
    setError('');
    try {
      const data = await searchSaves(q, token, mode);
      setSaves(data);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  }

  async function handleDelete(id) {
    try {
      await deleteSave(id, token);
      setSaves((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Nav */}
      <nav className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <span className="text-xl font-bold text-blue-600 tracking-tight">SaveLayer</span>
        <div className="flex items-center gap-4">
          <Link to="/digest" className="text-sm text-gray-600 hover:text-gray-900">
            Weekly digest
          </Link>
          <button
            onClick={signOut}
            className="text-sm text-gray-400 hover:text-gray-700"
          >
            Sign out
          </button>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Your library</h1>
          <span className="text-sm text-gray-400">{saves.length} saves</span>
        </div>

        <SearchBar onSearch={handleSearch} loading={searching} onClear={loadSaves} />

        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
        )}

        {loading ? (
          <div className="mt-12 flex justify-center">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : saves.length === 0 ? (
          <div className="mt-16 text-center text-gray-400">
            <p className="text-4xl mb-4">&#128204;</p>
            <p className="font-medium text-gray-600">No saves yet</p>
            <p className="text-sm mt-1">Install the Chrome extension and save your first page.</p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-4">
            {saves.map((save) => (
              <SaveCard key={save.id} save={save} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
