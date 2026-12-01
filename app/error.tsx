"use client";
// Any page crash (usually game data saved by an older version of the site) lands here instead of a blank error.
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const clear = () => {
    try { ["strataSimTeamsV3", "strataSimEconomy"].forEach((k) => localStorage.removeItem(k)); } catch {}
    location.href = "/";
  };
  return (
    <div className="wrap max-w-xl py-16">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="mt-2 text-mute">This browser may have game data saved by an older version of StrataSim. Try again, or start a fresh game in this browser.</p>
      <p className="mt-2 text-xs text-mute">{error.message}</p>
      <div className="mt-6 flex gap-2">
        <button className="btn" onClick={reset}>Try again</button>
        <button className="btn btn-primary" onClick={clear}>Start fresh game</button>
      </div>
    </div>
  );
}
