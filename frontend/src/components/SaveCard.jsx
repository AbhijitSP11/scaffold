import React, { useState } from 'react';

const PLATFORM_ICONS = {
  twitter: '&#120143;',
  linkedin: '&#128188;',
  youtube: '&#127909;',
  reddit: '&#128195;',
  web: '&#127760;',
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function SaveCard({ save, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  const icon = PLATFORM_ICONS[save.platform] || PLATFORM_ICONS.web;

  function handleDeleteClick() {
    if (confirming) {
      onDelete(save.id);
    } else {
      setConfirming(true);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="text-xl flex-shrink-0 mt-0.5"
            dangerouslySetInnerHTML={{ __html: icon }}
          />
          <div className="min-w-0">
            <a
              href={save.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-gray-900 hover:text-blue-600 line-clamp-2 leading-snug text-sm"
            >
              {save.title || save.url}
            </a>
            <p className="text-xs text-gray-400 mt-1 truncate">{save.url}</p>
          </div>
        </div>

        <button
          onClick={handleDeleteClick}
          onBlur={() => setConfirming(false)}
          className={`flex-shrink-0 text-xs px-2 py-1 rounded-md transition-colors ${
            confirming
              ? 'bg-red-50 text-red-600 hover:bg-red-100'
              : 'text-gray-300 hover:text-gray-500'
          }`}
        >
          {confirming ? 'Confirm?' : '&#10005;'}
        </button>
      </div>

      {save.summary && (
        <p className="mt-3 text-sm text-gray-600 leading-relaxed line-clamp-3">{save.summary}</p>
      )}

      <div className="mt-3 flex items-center gap-2 flex-wrap">
        {(save.tags || []).map((tag) => (
          <span
            key={tag}
            className="inline-block px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs text-gray-400">
        <span>{formatDate(save.saved_at)}</span>
        {save.read_time && <span>{save.read_time} min read</span>}
      </div>
    </div>
  );
}
