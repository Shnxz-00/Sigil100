/**
 * GPU liquid simulation: a damped wave equation on a float texture (ping-pong),
 * rendered as a refracting chrome surface over the chosen song's palette + sigil.
 */
import { useEffect, useRef, useState } from "react";
import { sigilPaths } from "../../lib/sigil";
import { bindFullscreenTriangle, createProgram } from "./glUtils";

const SIM = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uAspect;
uniform vec4 uDrops[8]; // xy, radius, strength

void main() {
  vec2 s = texture(uState, vUv).rg; // height, velocity
  float avg = 0.25 * (texture(uState, vUv - vec2(uTexel.x, 0.0)).r + texture(uState, vUv + vec2(uTexel.x, 0.0)).r
                    + texture(uState, vUv - vec2(0.0, uTexel.y)).r + texture(uState, vUv + vec2(0.0, uTexel.y)).r);
  s.g += (avg - s.r) * 1.9;
  s.g *= 0.986;
  s.r = (s.r + s.g) * 0.997;
  for (int i = 0; i < 8; i++) {
    vec4 d = uDrops[i];
    if (d.w == 0.0) continue;
    float k = max(0.0, 1.0 - length((vUv - d.xy) * vec2(uAspect, 1.0)) / d.z);
    s.r += (0.5 - 0.5 * cos(k * 3.14159)) * d.w;
  }
  outColor = vec4(s, 0.0, 1.0);
}`;

const RENDER = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uState;
uniform sampler2D uPrint;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uTime;
uniform vec3 uColors[5];

vec3 field(vec2 p) {
  p *= vec2(uAspect, 1.0) * 2.1;
  float t = uTime * 0.14;
  for (int i = 1; i < 4; i++) {
    float f = float(i);
    p.x += 0.42 / f * sin(f * 2.1 * p.y + t * f + 1.7);
    p.y += 0.42 / f * cos(f * 1.6 * p.x - t + 4.2);
  }
  float a = 0.5 + 0.5 * sin(p.x * 1.7 + p.y * 0.6);
  float b = 0.5 + 0.5 * sin(p.y * 2.1 - p.x * 0.4 + 2.0);
  vec3 c = mix(uColors[1], uColors[0], smoothstep(0.15, 0.85, a));
  c = mix(c, uColors[2], smoothstep(0.55, 1.0, b) * 0.9);
  c = mix(c, uColors[3], smoothstep(0.65, 1.0, 1.0 - a) * 0.75);
  c = mix(c, uColors[4], smoothstep(0.8, 1.0, 1.0 - b) * 0.65);
  return c;
}

void main() {
  float l = texture(uState, vUv - vec2(uTexel.x, 0.0)).r;
  float r = texture(uState, vUv + vec2(uTexel.x, 0.0)).r;
  float d = texture(uState, vUv - vec2(0.0, uTexel.y)).r;
  float u = texture(uState, vUv + vec2(0.0, uTexel.y)).r;
  vec3 n = normalize(vec3((l - r) * 9.0, (d - u) * 9.0, 1.0));
  vec2 bent = vUv + n.xy * 0.07;

  vec3 col = field(bent + n.xy * 0.18) * 0.82;
  float ink = texture(uPrint, vec2(bent.x, 1.0 - bent.y)).a;
  col = mix(col, vec3(0.96), ink * 0.92);

  vec3 light = normalize(vec3(-0.45, 0.6, 0.65));
  float spec = pow(max(dot(reflect(-light, n), vec3(0.0, 0.0, 1.0)), 0.0), 45.0);
  float slope = length(n.xy);
  float band = smoothstep(0.55, 1.0, sin((n.x - n.y) * 16.0));
  col += spec * smoothstep(0.02, 0.2, slope) * 1.1;
  col += band * slope * 1.4;
  col += vec3(0.9, 0.92, 1.0) * slope * 0.45;
  col *= 1.0 - 0.35 * length(vUv - 0.5);
  outColor = vec4(col, 1.0);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer };

export function RippleSim({ palette, seed, caption }: { palette: string[]; seed: string; caption: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const look = useRef({ palette, seed, caption, dirty: true });
  const splash = useRef<() => void>(() => {});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    look.current = { palette, seed, caption, dirty: true };
    splash.current();
  }, [palette, seed, caption]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) {
      return setFailed(true);
    }
    let sim: WebGLProgram;
    let view: WebGLProgram;
    try {
      sim = createProgram(gl, SIM);
      view = createProgram(gl, RENDER);
    } catch (err) {
      console.warn(err);
      return setFailed(true);
    }
    const unbind = bindFullscreenTriangle(gl);
    const loc = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

    let simW = 0;
    let simH = 0;
    let targets: Target[] = [];
    const makeTarget = (): Target => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simW, simH, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    };
    const freeTargets = () =>
      targets.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });

    const print = gl.createTexture()!;
    const board = document.createElement("canvas");
    const paintPrint = () => {
      const w = Math.min(1400, canvas.width);
      const h = Math.round((w * canvas.height) / canvas.width);
      board.width = w;
      board.height = h;
      const c = board.getContext("2d")!;
      c.fillStyle = "#fff";
      c.save();
      const size = Math.min(w, h) * 0.62;
      c.translate(w / 2, h * 0.43);
      c.scale(size / 200, size / 200);
      for (const d of sigilPaths(look.current.seed)) c.fill(new Path2D(d));
      c.restore();
      let font = Math.min(h * 0.16, w * 0.12);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `${font}px "Pirata One", serif`;
      const width = c.measureText(look.current.caption).width;
      if (width > w * 0.9) c.font = `${(font *= (w * 0.9) / width)}px "Pirata One", serif`;
      c.fillText(look.current.caption, w / 2, h * 0.85);
      gl.bindTexture(gl.TEXTURE_2D, print);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, board);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr));
      const w = Math.max(64, Math.round(Math.min(400, canvas.clientWidth / 2.8)));
      const h = Math.max(64, Math.round((w * canvas.clientHeight) / Math.max(1, canvas.clientWidth)));
      if (w !== simW || h !== simH) {
        freeTargets();
        simW = w;
        simH = h;
        targets = [makeTarget(), makeTarget()];
      }
      look.current.dirty = true;
    };

    const drops: number[][] = [];
    const addDrop = (x: number, y: number, radius: number, strength: number) => {
      if (drops.length < 8) drops.push([x, y, radius, strength]);
    };
    splash.current = () => {
      addDrop(0.5, 0.55, 0.2, 0.5);
      for (let i = 0; i < 4; i++) addDrop(Math.random(), Math.random(), 0.07, 0.25);
    };

    const colors = new Float32Array(look.current.palette.flatMap(rgb));
    const dropData = new Float32Array(32);
    let visible = false;
    let frame = 0;
    let lastRain = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const step = (withDrops: boolean) => {
      const [read, write] = targets;
      dropData.fill(0);
      if (withDrops) drops.splice(0, 8).forEach((d, i) => dropData.set(d, i * 4));
      gl.useProgram(sim);
      gl.bindFramebuffer(gl.FRAMEBUFFER, write.fbo);
      gl.viewport(0, 0, simW, simH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, read.tex);
      gl.uniform1i(loc(sim, "uState"), 0);
      gl.uniform2f(loc(sim, "uTexel"), 1 / simW, 1 / simH);
      gl.uniform1f(loc(sim, "uAspect"), simW / simH);
      gl.uniform4fv(loc(sim, "uDrops"), dropData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      targets = [write, read];
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      if (look.current.dirty) {
        look.current.dirty = false;
        paintPrint();
      }
      if (!still && now - lastRain > 850) {
        lastRain = now;
        addDrop(Math.random(), Math.random(), 0.03 + Math.random() * 0.04, 0.12 + Math.random() * 0.18);
      }
      look.current.palette.flatMap(rgb).forEach((v, i) => (colors[i] += (v - colors[i]) * 0.05));
      step(true);
      step(false);

      gl.useProgram(view);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[0].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, print);
      gl.uniform1i(loc(view, "uState"), 0);
      gl.uniform1i(loc(view, "uPrint"), 1);
      gl.uniform2f(loc(view, "uTexel"), 1 / simW, 1 / simH);
      gl.uniform1f(loc(view, "uAspect"), canvas.width / canvas.height);
      gl.uniform1f(loc(view, "uTime"), now / 1000);
      gl.uniform3fv(loc(view, "uColors"), colors);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    };

    let prev: { x: number; y: number } | null = null;
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height };
    };
    const onMove = (e: PointerEvent) => {
      const p = at(e);
      const speed = prev ? Math.hypot(p.x - prev.x, p.y - prev.y) : 0;
      // interpolate so fast strokes leave a continuous wake
      const n = prev ? Math.min(4, Math.ceil(speed / 0.025)) : 1;
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        const x = prev ? prev.x + (p.x - prev.x) * k : p.x;
        const y = prev ? prev.y + (p.y - prev.y) * k : p.y;
        addDrop(x, y, 0.045, Math.min(0.32, 0.08 + speed * 3) / Math.sqrt(n));
      }
      prev = p;
    };
    const onDown = (e: PointerEvent) => {
      const p = at(e);
      addDrop(p.x, p.y, 0.1, 0.8);
    };
    const onLeave = () => (prev = null);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: "100px" });
    io.observe(canvas);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerleave", onLeave);
    document.fonts.ready.then(() => (look.current.dirty = true));
    resize();
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerleave", onLeave);
      freeTargets();
      gl.deleteTexture(print);
      unbind();
      gl.deleteProgram(sim);
      gl.deleteProgram(view);
    };
  }, []);

  if (failed) {
    return (
      <div className="grid size-full place-items-center text-center" style={{ background: `linear-gradient(135deg, ${palette.join(",")})` }}>
        <p className="glass cut px-5 py-3 text-sm">Your browser can't run the liquid simulation (WebGL2 float textures).</p>
      </div>
    );
  }
  return <canvas ref={canvasRef} data-cursor="STIR" className="size-full touch-pan-y" aria-label={`Interactive liquid simulation tinted by ${caption}`} role="img" />;
}
