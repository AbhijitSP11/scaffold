import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDigest } from '../lib/api';
import SaveCard from '../components/SaveCard';

export default function DigestPage({ session }) {
  const token = session.access_token;
  const [digest, setDigest] = useState([]);
  const [generatedAt, setGeneratedAt] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await fetchDigest(token);
        setDigest(data.digest || []);
        setGeneratedAt(data.generatedAt || '');
        setMessage(data.message || '');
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
        <span
          className="text-xl font-bold tracking-tight ml-auto"
          style={{ color: '#1B3A5C' }}
        >
          SaveLayer
        </span>
      </nav>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Weekly digest</h1>
        {generatedAt && (
          <p className="text-sm text-gray-400 mb-8">
            Generated {new Date(generatedAt).toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        )}

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
        )}

        {loading ? (
          <div className="flex justify-center mt-12">
            <div
              className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: '#1B3A5C', borderTopColor: 'transparent' }}
            />
          </div>
        ) : message ? (
          <div className="mt-8 text-center text-gray-400">
            <p className="text-4xl mb-4">&#128221;</p>
            <p className="text-gray-600 font-medium">{message}</p>
          </div>
        ) : digest.length === 0 ? (
          <div className="mt-8 text-center text-gray-400">
            <p className="text-4xl mb-4">&#128221;</p>
            <p className="text-gray-600 font-medium">No digest available yet.</p>
            <p className="text-sm mt-1">Save more content and check back after 2 weeks.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {digest.map((save) => (
              <div key={save.id}>
                {save.reason && (
                  <p className="text-xs text-gray-500 mb-1 px-1 italic">
                    &#x1F4A1; {save.reason}
                  </p>
                )}
                <SaveCard save={save} onDelete={() => {}} />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
