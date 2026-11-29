import { useState } from "react";

/**
 * A red skull that stands for "die". It shakes as it appears and again on each
 * click, as a dead effect does in Effect Institute (MIT, © Kit Langton).
 */
export const DeathSkull = () => {
  const [replays, setReplays] = useState(0);

  return (
    <button
      className="death-skull"
      onClick={() => {
        setReplays((count) => count + 1);
      }}
      type="button"
    >
      {/* A new key restarts the shake. Icon: Phosphor "skull-fill", MIT, see
          LICENSE.phosphor.md. */}
      <svg
        aria-hidden="true"
        data-replay={replays > 0 ? "" : undefined}
        fill="currentColor"
        key={replays}
        viewBox="0 0 256 256"
      >
        <path d="M128,16C70.65,16,24,60.86,24,116c0,34.1,18.27,66,48,84.28V216a16,16,0,0,0,16,16h8a4,4,0,0,0,4-4V200.27a8.17,8.17,0,0,1,7.47-8.25,8,8,0,0,1,8.53,8v28a4,4,0,0,0,4,4h16a4,4,0,0,0,4-4V200.27a8.17,8.17,0,0,1,7.47-8.25,8,8,0,0,1,8.53,8v28a4,4,0,0,0,4,4h8a16,16,0,0,0,16-16V200.28C213.73,182,232,150.1,232,116,232,60.86,185.35,16,128,16ZM92,152a20,20,0,1,1,20-20A20,20,0,0,1,92,152Zm72,0a20,20,0,1,1,20-20A20,20,0,0,1,164,152Z" />
      </svg>
      <span className="sr-only">die</span>
    </button>
  );
};
