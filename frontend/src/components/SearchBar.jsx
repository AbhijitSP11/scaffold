import React, { useState } from 'react';

export default function SearchBar({ onSearch, loading, onClear }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('keyword');

  function handleSubmit(e) {
    e.preventDefault();
    onSearch(query, mode);
  }

  function handleClear() {
    setQuery('');
    onClear();
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your saves…"
          className="w-full pl-4 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 text-lg leading-none"
          >
            &#10005;
          </button>
        )}
      </div>

      <select
        value={mode}
        onChange={(e) => setMode(e.target.value)}
        className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="keyword">Keyword</option>
        <option value="semantic">AI search</option>
      </select>

      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-medium transition-colors"
      >
        {loading ? '…' : 'Search'}
      </button>
    </form>
  );
}
