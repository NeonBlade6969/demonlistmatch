import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyIdButtonProps {
  levelId: number;
  compact?: boolean;
  className?: string;
}

export const CopyIdButton: React.FC<CopyIdButtonProps> = ({
  levelId,
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(String(levelId));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.createElement('textarea');
      el.value = String(levelId);
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy Level ID: ${levelId}`}
      className={`inline-flex items-center gap-1.5 rounded font-mono text-xs font-medium transition ${
        copied
          ? 'border border-emerald-700/60 bg-emerald-950/60 text-emerald-300'
          : 'border border-[#303642] bg-[#1e222b] text-zinc-200 hover:border-zinc-500 hover:text-white'
      } ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>Copied {levelId}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-zinc-400" />
          <span>{compact ? levelId : `Copy ID: ${levelId}`}</span>
        </>
      )}
    </button>
  );
};
