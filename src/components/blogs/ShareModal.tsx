import { useState } from 'react';

interface ShareModalProps {
  isOpen: boolean;
  title: string;
  url: string;
  onClose: () => void;
}

export function ShareModal({ isOpen, title, url, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Share Story</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <i className="fas fa-times" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <a
            href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
            target="_blank"
            rel="noreferrer"
            className="p-3 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition text-sm font-semibold"
          >
            <i className="fab fa-whatsapp text-xl block mb-1" />
            WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noreferrer"
            className="p-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition text-sm font-semibold"
          >
            <i className="fab fa-facebook text-xl block mb-1" />
            Facebook
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
            target="_blank"
            rel="noreferrer"
            className="p-3 rounded-xl bg-gray-100 text-gray-800 hover:bg-gray-200 transition text-sm font-semibold"
          >
            <i className="fab fa-x-twitter text-xl block mb-1" />
            X
          </a>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            readOnly
            value={url}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-600 bg-gray-50"
          />
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-gray-800 cursor-pointer"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}
