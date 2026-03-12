import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDigest } from '../lib/api';

export default function DigestPage({ session }) {
  const token = session.access_token;
  const [digest, setDigest] = useState('');
  const [saveCount, setSaveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await fetchDigest(token);
        setDigest(data.digest);
        setSaveCount(data.saveCount || 0);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }
    load();
  }, [token]);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-4">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-800">
          &larr; Back to library
        </Link>
        <span className="text-xl font-bold text-blue-600 tracking-tight ml-auto">SaveLayer</span>
      </nav>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Weekly digest</h1>
        <p className="text-sm text-gray-400 mb-8">
          {saveCount > 0 ? `Based on ${saveCount} saves from the past 7 days` : 'Your saves from the past 7 days'}
        </p>

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
        )}

        {loading ? (
          <div className="flex justify-center mt-12">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="prose prose-sm max-w-none bg-white rounded-2xl border border-gray-100 p-8 shadow-sm">
            <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed">{digest}</pre>
          </div>
        )}
      </main>
    </div>
  );
}
