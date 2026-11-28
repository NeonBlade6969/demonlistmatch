import React from 'react';
import { Cookie } from 'lucide-react';
import { CookieConsentState } from '../utils/cookies';

interface CookieBannerProps {
  consent: CookieConsentState;
  onAccept: () => void;
  onDecline: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({
  consent,
  onAccept,
  onDecline,
}) => {
  if (consent !== 'pending') return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl lg:left-60">
      <div className="panel-elevated rounded-md p-4 shadow-2xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Would you like to accept cookies so we can store your profile data?
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Used only to save your beaten demons, progress, attempts, and profile stats in your browser.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={onDecline}
              className="rounded border border-[#303642] bg-[#16191f] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="rounded bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500"
            >
              Accept Cookies
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
