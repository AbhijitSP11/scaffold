import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { signOut } from '../lib/supabase';
import { fetchSaves, deleteSave, searchSaves } from '../lib/api';
import SaveCard from '../components/SaveCard';

const PLATFORMS = ['all', 'twitter', 'linkedin', 'youtube', 'reddit', 'web'];

const PLATFORM_LABELS = {
  all: 'All',
  twitter: 'Twitter',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  reddit: 'Reddit',
  web: 'Web',
};

const PAGE_SIZE = 20;

export default function LibraryPage({ session }) {
  const token = session.access_token;
  const [allSaves, setAllSaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const loadSaves = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchSaves(token);
      setAllSaves(data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadSaves();
  }, [loadSaves]);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return loadSaves();
    setSearching(true);
    setError('');
    try {
      const data = await searchSaves(query, token, 'keyword');
      setAllSaves(data);
      setPlatformFilter('all');
      setVisibleCount(PAGE_SIZE);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  }

  function handleClear() {
    setQuery('');
    setPlatformFilter('all');
    setVisibleCount(PAGE_SIZE);
    loadSaves();
  }

  async function handleDelete(id) {
    try {
      await deleteSave(id, token);
      setAllSaves((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  // Apply platform filter
  const filtered =
    platformFilter === 'all'
      ? allSaves
      : allSaves.filter((s) => s.platform === platformFilter);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Nav */}
      <nav className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <span className="text-xl font-bold tracking-tight" style={{ color: '#1B3A5C' }}>
          SaveLayer
        </span>
        <div className="flex items-center gap-4">
          <Link to="/digest" className="text-sm text-gray-600 hover:text-gray-900">
            Weekly digest
          </Link>
          <button onClick={signOut} className="text-sm text-gray-400 hover:text-gray-700">
            Sign out
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Your library</h1>
          <span className="text-sm text-gray-400">{filtered.length} saves</span>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your saves…"
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg disabled:opacity-50 transition-colors"
            style={{ backgroundColor: '#1B3A5C' }}
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg"
            >
              Clear
            </button>
          )}
        </form>

        {/* Platform filter bar */}
        <div className="flex gap-2 flex-wrap mb-6">
          {PLATFORMS.map((p) => (
            <button
              key={p}
              onClick={() => {
                setPlatformFilter(p);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                platformFilter === p
                  ? 'text-white border-transparent'
                  : 'text-gray-600 border-gray-200 bg-white hover:bg-gray-50'
              }`}
              style={
                platformFilter === p
                  ? { backgroundColor: '#1B3A5C', borderColor: '#1B3A5C' }
                  : {}
              }
            >
              {PLATFORM_LABELS[p]}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
        )}

        {loading ? (
          <div className="flex justify-center mt-12">
            <div
              className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: '#1B3A5C', borderTopColor: 'transparent' }}
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-16 text-center text-gray-400">
            <p className="text-4xl mb-4">&#128204;</p>
            <p className="font-medium text-gray-600">
              {platformFilter !== 'all'
                ? `No ${PLATFORM_LABELS[platformFilter]} saves yet`
                : 'No saves yet'}
            </p>
            <p className="text-sm mt-1">Install the Chrome extension and save your first page.</p>
          </div>
        ) : (
          <>
            {/* Masonry grid — 1 col mobile, 2 col md, 3 col lg */}
            <div className="columns-1 md:columns-2 lg:columns-3 gap-4">
              {visible.map((save) => (
                <div key={save.id} className="break-inside-avoid mb-4">
                  <SaveCard save={save} onDelete={handleDelete} />
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center mt-8">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-6 py-2 text-sm font-medium border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
