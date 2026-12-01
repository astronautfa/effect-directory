import { useState } from "react";
import { deathSkullPath } from "#components/death-skull-shape";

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
        <path d={deathSkullPath} />
      </svg>
      <span className="sr-only">die</span>
    </button>
  );
};
