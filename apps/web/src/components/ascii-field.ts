/**
 * A drifting field of characters drawn by one fragment shader, with a lens that
 * follows the pointer. The idea and the lens come from Holocron's
 * `VideoBackgroundShader` (MIT, © Tommy Morelli); here noise replaces the video.
 */

// Ordered from light to heavy; the brightness of a cell picks one.
const characters = [
  " ",
  ".",
  ":",
  "-",
  "~",
  "=",
  "e",
  "f",
  "f",
  "e",
  "c",
  "t",
] as const;

/** One character cell, in CSS pixels. */
const cellSize = 11;
const glyphSize = 64;

const vertexSource = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragmentSource = `
precision highp float;
uniform sampler2D atlas;
uniform vec3 color;
uniform vec2 pointer;
uniform float cell;
uniform float count;
uniform float strength;
uniform float time;

float random(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(random(i), random(i + vec2(1.0, 0.0)), u.x),
    mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  return noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15;
}

void main() {
  vec2 index = floor(gl_FragCoord.xy / cell);
  vec2 center = (index + 0.5) * cell;

  vec2 offset = center - pointer;
  float radius = cell * 16.0;
  float lens = strength * exp(-dot(offset, offset) / (radius * radius * 0.5));

  vec2 p = (pointer + offset * (1.0 - 0.3 * lens)) / (cell * 24.0);
  float drift = time * 0.07;
  vec2 warp = vec2(fbm(p + drift), fbm(p - drift + 4.2));
  float light = smoothstep(0.38, 0.78, fbm(p + 1.6 * warp + vec2(drift, -drift)));
  light = max(light, lens * 0.7);
  light *= 1.0 + 0.35 * lens * sin(length(offset) / cell * 1.3 - time * 4.0);
  light = clamp(light, 0.0, 1.0);

  float jitter = random(index + floor(time * 3.0)) - 0.5;
  float glyph = floor(clamp(light * (count - 1.0) + jitter * 3.0, 0.0, count - 1.0));
  vec2 inside = clamp(fract(gl_FragCoord.xy / cell), 0.02, 0.98);
  float alpha = texture2D(atlas, vec2((glyph + inside.x) / count, inside.y)).r * light;
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

/** Resolves any CSS colour, whatever its colour space, to sRGB between 0 and 1. */
const toRgb = (color: string): [number, number, number] => {
  const context = document.createElement("canvas").getContext("2d");

  if (context === null) {
    return [1, 1, 1];
  }

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  const [red = 255, green = 255, blue = 255] = context.getImageData(
    0,
    0,
    1,
    1
  ).data;

  return [red / 255, green / 255, blue / 255];
};

/** The characters in a row, white on black, ready to upload as a texture. */
const drawAtlas = (font: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = characters.length * glyphSize;
  canvas.height = glyphSize;
  const context = canvas.getContext("2d");

  if (context !== null) {
    context.fillStyle = "black";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "white";
    context.font = font;
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (const [position, character] of characters.entries()) {
      context.fillText(character, (position + 0.5) * glyphSize, glyphSize / 2);
    }
  }

  return canvas;
};

const compile = (gl: WebGLRenderingContext) => {
  const program = gl.createProgram();

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ] as const) {
    const shader = gl.createShader(type);

    if (shader === null) {
      return null;
    }

    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }

  gl.linkProgram(program);

  return gl.getProgramParameter(program, gl.LINK_STATUS) === true
    ? program
    : null;
};

const nothingToStop = () => {
  // No field was started.
};

/**
 * Animates the field on a canvas in the canvas's text colour and font, and
 * returns a function that stops it. It draws nothing without WebGL, holds still
 * for readers who prefer reduced motion, and rests while off screen.
 */
export const startAsciiField = (canvas: HTMLCanvasElement): (() => void) => {
  const gl = canvas.getContext("webgl", { antialias: false });
  const program = gl === null ? null : compile(gl);

  if (gl === null || program === null) {
    return nothingToStop;
  }

  gl.useProgram(program);

  // One triangle that covers the canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const style = getComputedStyle(canvas);
  gl.uniform3f(uniform("color"), ...toRgb(style.color));
  gl.uniform1f(uniform("count"), characters.length);
  const time = uniform("time");
  const pointer = uniform("pointer");
  const strength = uniform("strength");
  const cell = uniform("cell");

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const font = `700 ${Math.round(glyphSize * 0.85)}px ${style.fontFamily}`;

  const upload = () => {
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      drawAtlas(font)
    );
  };

  upload();

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lens = { strength: 0, x: 0, y: 0 };
  // Where the pointer rests over the canvas, in viewport coordinates.
  let target: { x: number; y: number } | null = null;
  let frame = 0;
  let visible = true;
  let previous = 0;

  const draw = (now: number) => {
    const elapsed = Math.min((now - previous) / 1000, 0.05);
    previous = now;

    if (target !== null) {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const x = (target.x - rect.left) * scale;
      // The shader counts rows from the bottom.
      const y = (rect.bottom - target.y) * scale;
      const follow = lens.strength < 0.01 ? 1 : 1 - Math.exp(-elapsed * 5);
      lens.x += (x - lens.x) * follow;
      lens.y += (y - lens.y) * follow;
    }

    lens.strength +=
      ((target === null ? 0 : 1) - lens.strength) *
      (1 - Math.exp(-elapsed * 6));

    gl.uniform1f(time, now / 1000);
    gl.uniform2f(pointer, lens.x, lens.y);
    gl.uniform1f(strength, lens.strength);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.dataset.ready = "";
  };

  const loop = (now: number) => {
    draw(now);
    frame = requestAnimationFrame(loop);
  };

  const play = () => {
    cancelAnimationFrame(frame);

    if (visible) {
      frame = requestAnimationFrame(still ? draw : loop);
    }
  };

  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(cell, cellSize * ratio);
    play();
  });

  resize.observe(canvas);

  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    play();
  });

  intersection.observe(canvas);

  const listeners = new AbortController();
  const { signal } = listeners;

  // The page's text sits above the canvas, so the window is what hears the pointer.
  if (!still) {
    addEventListener(
      "pointermove",
      (event) => {
        const rect = canvas.getBoundingClientRect();
        const over = event.clientY >= rect.top && event.clientY <= rect.bottom;
        target = over ? { x: event.clientX, y: event.clientY } : null;
      },
      { passive: true, signal }
    );
    document.documentElement.addEventListener(
      "pointerleave",
      () => {
        target = null;
      },
      { signal }
    );
  }

  // The web font may arrive after the first frame.
  void (async () => {
    await document.fonts.load(font);

    if (!signal.aborted) {
      upload();
      play();
    }
  })();

  return () => {
    listeners.abort();
    cancelAnimationFrame(frame);
    resize.disconnect();
    intersection.disconnect();
    // The context stays alive: React may start the field on this canvas again.
    gl.deleteProgram(program);
  };
};
