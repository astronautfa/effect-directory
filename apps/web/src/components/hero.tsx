import { useEffect, useRef } from "react";
import { startAsciiField } from "#components/ascii-field";
import { DeathSkull } from "#components/death-skull";
import { FrameRule } from "#components/frame";

const Background = () => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(
    () =>
      canvas.current === null ? undefined : startAsciiField(canvas.current),
    []
  );

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <canvas
        className="size-full font-mono text-link opacity-0 transition-opacity duration-700 data-ready:opacity-60"
        ref={canvas}
      />
      <div className="hero-fade absolute inset-0" />
    </div>
  );
};

/**
 * The home page's full-width opening: the title over an animated field, with
 * Effect's logo for its name and a skull for its last word.
 */
export const Hero = () => (
  <>
    <section className="relative">
      <Background />
      <div className="frame-container relative py-24 sm:py-32 lg:py-40">
        <h1 className="text-center text-3xl leading-tight font-medium tracking-tight text-balance sm:text-5xl sm:leading-tight lg:text-6xl lg:leading-tight">
          <span className="block">
            Directory for{" "}
            {/* A mask, so the logo takes the colour of the title around it. */}
            <span className="effect-logo hero-logo">
              <span className="sr-only">Effect</span>
            </span>
          </span>
          <span className="block text-muted-foreground">
            {/* The skull never wraps onto a line of its own. */}
            to help you{" "}
            <span className="whitespace-nowrap">
              not <DeathSkull />
            </span>
          </span>
        </h1>
      </div>
    </section>
    <FrameRule />
  </>
);
