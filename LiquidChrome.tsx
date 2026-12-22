/**
 * Hero centrepiece: raymarched liquid-chrome metaballs that follow the pointer.
 * Pauses offscreen, scales its own resolution to hold frame rate.
 */
import { useEffect, useRef, useState } from "react";
import art from "../../assets/art/sigil.webp";
import { getTheme } from "../../lib/theme";
import { cn } from "../../utils/cn";
import { bindFullscreenTriangle, createProgram } from "./glUtils";

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uScroll;
uniform float uLight;
uniform float uDistance;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float map(vec3 p) {
  float t = uTime * 0.42;
  vec3 q = p;
  q.xz *= rot(t * 0.3);
  q.xy *= rot(sin(t * 0.21) * 0.35);
  float d = length(q) - 0.7 + uScroll * 0.28;
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    vec3 o = vec3(sin(t * 1.1 + f * 1.7), cos(t * 0.83 + f * 2.3), sin(t * 0.71 + f * 3.1));
    o *= vec3(1.25, 0.8, 0.7) * (1.0 + uScroll * 0.8);
    d = smin(d, length(q - o) - (0.2 + 0.09 * sin(f * 5.0 + t)), 0.42);
  }
  d = smin(d, length(p - vec3(uPointer, 0.35)) - 0.3, 0.55);
  d += 0.028 * sin(6.0 * q.x + t * 2.1) * sin(6.0 * q.y + t * 1.7) * sin(6.0 * q.z + t * 1.3);
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0) * 0.002;
  return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx));
}

// procedural photo studio for the chrome to reflect
vec3 studio(vec3 r) {
  float up = r.y * 0.5 + 0.5;
  vec3 col = mix(vec3(0.012, 0.012, 0.022), vec3(0.45, 0.47, 0.58), smoothstep(0.28, 0.96, up));
  col += vec3(0.95, 0.96, 1.0) * smoothstep(0.84, 0.99, sin(r.x * 5.0 + r.y * 2.5 + uTime * 0.25)) * 0.95;
  col += vec3(1.0) * smoothstep(0.08, 0.0, abs(r.y - 0.16 - 0.12 * r.x)) * 0.75;
  col += vec3(1.0, 0.14, 0.3) * pow(max(dot(r, normalize(vec3(-0.75, -0.55, 0.35))), 0.0), 4.0) * 1.25;
  col += vec3(0.35, 0.5, 1.0) * pow(max(dot(r, normalize(vec3(0.85, 0.1, 0.5))), 0.0), 8.0) * 0.8;
  return col * mix(1.0, 0.82, uLight);
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y);
  vec3 ro = vec3(0.0, 0.0, uDistance);
  vec3 rd = normalize(vec3(uv, -2.3));

  float b = dot(ro, rd);
  float h = b * b - (dot(ro, ro) - 8.4); // bounding sphere
  if (h < 0.0) { outColor = vec4(0.0); return; }
  float t = -b - sqrt(h);
  float tMax = -b + sqrt(h);
  float px = 2.0 / (2.3 * min(uRes.x, uRes.y));

  float closest = 1e3, closestT = t;
  bool hit = false;
  for (int i = 0; i < 72; i++) {
    float d = map(ro + rd * t);
    float rel = d / (t * px);
    if (rel < closest) { closest = rel; closestT = t; }
    if (d < t * px * 0.6) { hit = true; closestT = t; break; }
    t += d * 0.86;
    if (t > tMax) break;
  }
  float alpha = hit ? 1.0 : 1.0 - smoothstep(0.6, 1.8, closest);
  if (alpha <= 0.0) { outColor = vec4(0.0); return; }

  vec3 p = ro + rd * closestT;
  vec3 n = normalAt(p);
  float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  vec3 col = studio(reflect(rd, n));
  col *= 1.0 + 0.5 * fres * cos(6.2831 * (fres * 1.2 + vec3(0.0, 0.33, 0.67)));
  col += fres * 0.3;
  col = col / (1.0 + col * 0.16);
  outColor = vec4(col * alpha, alpha);
}`;

export function LiquidChrome({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
    if (!gl) return setFailed(true);

    let program: WebGLProgram;
    try {
      program = createProgram(gl, FRAGMENT);
    } catch (err) {
      console.warn(err);
      return setFailed(true);
    }
    const unbind = bindFullscreenTriangle(gl);
    gl.useProgram(program);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("uRes");
    const uTime = u("uTime");
    const uPointer = u("uPointer");
    const uScroll = u("uScroll");
    const uLight = u("uLight");
    const uDistance = u("uDistance");
    // pull the camera back on portrait screens so the title stays readable
    const distance = () => (canvas.clientWidth < canvas.clientHeight ? 6.4 : 4.9);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let quality = window.matchMedia("(pointer: coarse)").matches ? 0.55 : 0.72;
    let visible = true;
    let frame = 0;
    let last = performance.now();
    let slow = 0;
    let samples = 0;
    let time = 4; // start on a pleasing pose
    let movedAt = -1e9;
    const target = { x: 1.4, y: -0.3 };
    const eased = { x: 1.4, y: -0.3 };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 1.5) * quality;
      canvas.width = Math.max(2, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(2, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uPointer, eased.x, eased.y);
      gl.uniform1f(uScroll, Math.min(1, window.scrollY / window.innerHeight));
      gl.uniform1f(uLight, getTheme() === "bone" ? 1 : 0);
      gl.uniform1f(uDistance, distance());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(64, now - last);
      last = now;
      if (!visible) return;
      time += dt / 1000;

      // drift on its own when the pointer is idle
      if (now - movedAt > 2500) {
        target.x = Math.sin(time * 0.5) * 1.7;
        target.y = Math.cos(time * 0.73) * 0.9;
      }
      eased.x += (target.x - eased.x) * 0.06;
      eased.y += (target.y - eased.y) * 0.06;
      draw();

      // adaptive resolution
      slow += dt;
      if (++samples === 40) {
        const avg = slow / samples;
        const next = avg > 24 ? quality * 0.82 : avg < 17.5 ? quality * 1.06 : quality;
        const clamped = Math.max(0.35, Math.min(0.9, next));
        if (Math.abs(clamped - quality) > 0.02) {
          quality = clamped;
          resize();
        }
        slow = samples = 0;
      }
    };

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const min = Math.min(r.width, r.height);
      target.x = ((e.clientX - r.left) * 2 - r.width) / min;
      target.y = -((e.clientY - r.top) * 2 - r.height) / min;
      const world = (distance() - 0.35) / 2.3; // screen -> world units at the blob's depth
      target.x *= world;
      target.y *= world;
      movedAt = performance.now();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced) draw();
    });
    resizeObserver.observe(canvas);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(canvas);
    const themeObserver = new MutationObserver(() => reduced && draw());
    themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const onLost = (e: Event) => {
      e.preventDefault();
      setFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    resize();
    if (reduced) draw();
    else {
      window.addEventListener("pointermove", onPointer, { passive: true });
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      unbind();
      gl.deleteProgram(program);
    };
  }, []);

  if (failed) {
    return (
      <div className={cn("grid place-items-center", className)}>
        <img src={art} alt="" className="art-blend w-[min(90vw,640px)]" />
      </div>
    );
  }
  return <canvas ref={canvasRef} className={cn("size-full", className)} aria-hidden="true" />;
}
