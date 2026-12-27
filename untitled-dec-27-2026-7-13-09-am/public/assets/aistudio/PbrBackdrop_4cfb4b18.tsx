import { useEffect, useRef, useState } from 'react';

interface PbrBackdropProps {
  /** Renders the true 3D concave skate-ramp cross trough along X=50% / Y=50% (home quadrant view) */
  showCross?: boolean;
}

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

/**
 * Physically based anodized violet-indigo / obsidian monolithic slab shader.
 * Evaluates a true heightmap H(x, y) where each quadrant smoothly curves downward
 * along X=0.5 and Y=0.5 (concave "skate-ramp" bevels, ~42px wide per side),
 * computes analytic/finite-difference 3D normals N = normalize(vec3(-dH/dx, -dH/dy, 1.0)),
 * and lights the slab using GGX specular + Schlick Fresnel + slow-breathing directional
 * & rim lights in deep indigo, amethyst, and cool sapphire tones.
 * Zero flat black CSS stripes, zero circular arcs, 2% crisp micro-roughness grain.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uShowCross;
  uniform float uIsMobile;
  uniform float uDpr;

  // High-frequency crisp hash noise for 2% anodized micro-roughness
  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  // Smooth value noise for subtle subsurface anodized tonal richness (no circular arcs)
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Smooth concave profile: flat tangent on slab edge, parabolic skate-ramp curve into seam
  float rampCurve(float distCss, float widthCss) {
    float t = clamp(distCss / widthCss, 0.0, 1.0);
    float s = smoothstep(0.0, 1.0, t);
    float p = 1.0 - (1.0 - t) * (1.0 - t);
    return 1.0 - (s * 0.58 + p * 0.42);
  }

  // Heightmap H(px) in CSS pixels; flat slab = 0.0, deep seam = -rampDepth
  float evalHeight(vec2 pxCss) {
    if (uShowCross < 0.5 || uIsMobile > 0.5) return 0.0;

    vec2 resCss = uResolution / max(uDpr, 1.0);
    float rampWidth = 46.0;   // 36-48px concave skate-ramp width per side
    float rampDepth = 28.0;   // Strong true 3D curvature producing crisp shadow & satin sheen

    float dx = abs(pxCss.x - resCss.x * 0.5);
    float dy = abs(pxCss.y - resCss.y * 0.5);

    float hx = rampCurve(dx, rampWidth);
    float hy = rampCurve(dy, rampWidth);

    // Architectural mitered cross-bowl: clean 45° diagonal valley meeting with subtle rounding
    float profile = max(hx, hy);
    float bowl = hx * hy * 0.16;
    profile = clamp(profile + bowl, 0.0, 1.12);

    // Crisp narrow shadow seam right along the very center bottom (~1.6px)
    float dSeam = min(dx, dy);
    float microGroove = (1.0 - smoothstep(0.0, 2.0, dSeam)) * 0.34;

    return -(profile * rampDepth) - microGroove * rampDepth * 0.35;
  }

  // GGX / Trowbridge-Reitz Normal Distribution Function
  float distributionGGX(vec3 N, vec3 H, float roughness) {
    float a = roughness * roughness;
    float a2 = a * a;
    float NdotH = max(dot(N, H), 0.0);
    float NdotH2 = NdotH * NdotH;
    float denom = NdotH2 * (a2 - 1.0) + 1.0;
    return a2 / max(3.14159265 * denom * denom, 0.0001);
  }

  // Schlick-GGX Geometry term
  float geometrySchlickGGX(float NdotV, float roughness) {
    float r = roughness + 1.0;
    float k = (r * r) / 8.0;
    return NdotV / max(NdotV * (1.0 - k) + k, 0.0001);
  }

  float geometrySmith(vec3 N, vec3 V, vec3 L, float roughness) {
    float NdotV = max(dot(N, V), 0.0);
    float NdotL = max(dot(N, L), 0.0);
    return geometrySchlickGGX(NdotV, roughness) * geometrySchlickGGX(NdotL, roughness);
  }

  vec3 fresnelSchlick(float cosTheta, vec3 F0) {
    return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
  }

  // Evaluate full PBR direct lighting for one directional light
  vec3 evalLight(vec3 N, vec3 V, vec3 L, vec3 lightColor, vec3 albedo, vec3 F0, float roughness, float metalness) {
    vec3 H = normalize(V + L);
    float NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0001) return vec3(0.0);

    float D = distributionGGX(N, H, roughness);
    float G = geometrySmith(N, V, L, roughness);
    vec3 F = fresnelSchlick(max(dot(H, V), 0.0), F0);

    vec3 numerator = D * G * F;
    float denom = max(4.0 * max(dot(N, V), 0.0) * NdotL, 0.001);
    vec3 specular = numerator / denom;

    vec3 kD = (vec3(1.0) - F) * (1.0 - metalness);
    vec3 diffuse = kD * albedo / 3.14159265;

    return (diffuse + specular) * lightColor * NdotL;
  }

  void main() {
    // Screen coordinates in CSS pixels with Y=0 at TOP (matching CSS layout & top-left lighting)
    vec2 pxPhys = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
    vec2 resCss = uResolution / max(uDpr, 1.0);
    vec2 pxCss = pxPhys / max(uDpr, 1.0);
    vec2 uv = pxCss / max(resCss, vec2(1.0));

    // Finite difference height sampling for true 3D surface normal (in CSS px)
    float eps = 1.0;
    float hC = evalHeight(pxCss);
    float hL = evalHeight(pxCss - vec2(eps, 0.0));
    float hR = evalHeight(pxCss + vec2(eps, 0.0));
    float hU = evalHeight(pxCss - vec2(0.0, eps)); // up = smaller y
    float hD = evalHeight(pxCss + vec2(0.0, eps)); // down = larger y

    float dHdx = (hR - hL) / (2.0 * eps);
    float dHdy = (hD - hU) / (2.0 * eps);

    // Note: in our lighting basis, +X = right, +Y = UP (so flip dHdy sign), +Z = out toward viewer
    vec3 N = normalize(vec3(-dHdx, dHdy, 1.0));
    vec3 V = normalize(vec3((0.5 - uv.x) * 0.16, (uv.y - 0.5) * 0.16, 1.0));

    // Subtle organic sheen variation across the monolithic slab (deep indigo / amethyst / sapphire)
    float t = uTime * 0.14;
    float flowA = vnoise(uv * vec2(2.6, 2.2) + vec2(sin(t) * 0.45, cos(t * 0.7) * 0.35));
    float flowB = vnoise(uv * vec2(3.8, 3.1) - vec2(cos(t * 0.85) * 0.4, sin(t * 0.6) * 0.42));
    float grain = hash21(floor(pxPhys)); // crisp 1px anodized micro-grain

    // Deep noble obsidian-indigo / royal-violet anodized base albedo
    vec3 baseIndigo = vec3(0.028, 0.017, 0.072);     // rich dark indigo
    vec3 baseAmethyst = vec3(0.048, 0.026, 0.118);   // noble amethyst
    vec3 baseSapphire = vec3(0.019, 0.032, 0.095);   // cool midnight sapphire

    float gradDiag = clamp(uv.x * 0.55 + uv.y * 0.45, 0.0, 1.0);
    vec3 albedo = mix(baseAmethyst, baseIndigo, gradDiag);
    albedo = mix(albedo, baseSapphire, smoothstep(0.30, 0.88, flowB) * 0.48);
    albedo += (flowA - 0.5) * vec3(0.014, 0.009, 0.032);

    // 2% crisp micro-roughness texture variation (tactile bead-blasted anodized metal, zero soap)
    float microRough = (grain - 0.5) * 0.022;
    float roughness = clamp(0.38 + microRough + (flowB - 0.5) * 0.04, 0.24, 0.58);
    float metalness = 0.68;
    vec3 F0 = mix(vec3(0.04), albedo * 2.6 + vec3(0.022, 0.016, 0.048), metalness);

    // Slow-breathing directional KEY light from TOP-LEFT (illuminates lower/right skate-ramps naturally!)
    // Since +Y is UP, top-left means L.x < 0, L.y > 0, L.z > 0
    vec3 keyDir = normalize(vec3(
      -0.58 + sin(t * 0.9) * 0.08,
      0.56 + cos(t * 0.75) * 0.07,
      0.58
    ));
    vec3 keyColor = vec3(0.68, 0.56, 1.25); // refined lavender-sapphire studio softbox

    // Opposite secondary RIM / FILL light from BOTTOM-RIGHT (deep amethyst/indigo satin wrap)
    vec3 rimDir = normalize(vec3(
      0.62 + cos(t * 0.65) * 0.09,
      -0.54 + sin(t * 0.8) * 0.08,
      0.58
    ));
    vec3 rimColor = vec3(0.34, 0.22, 0.72);

    // Subtle cool sapphire grazing overhead strip light for silky skate-ramp roll reflection
    vec3 topDir = normalize(vec3(
      -0.16 + sin(t * 0.5) * 0.14,
      0.72,
      0.66
    ));
    vec3 topColor = vec3(0.28, 0.36, 0.76);

    // Combine PBR direct lighting
    vec3 color = vec3(0.0);
    color += evalLight(N, V, keyDir, keyColor, albedo, F0, roughness, metalness);
    color += evalLight(N, V, rimDir, rimColor, albedo, F0, roughness + 0.08, metalness);
    color += evalLight(N, V, topDir, topColor, albedo, F0, roughness + 0.04, metalness);

    // Ambient hemisphere fill (matches deep violet-obsidian studio environment)
    float hemi = N.y * 0.5 + 0.5;
    vec3 ambient = mix(vec3(0.014, 0.009, 0.036), vec3(0.038, 0.025, 0.095), hemi) * (albedo * 4.8);

    // Ambient Occlusion strictly proportional to true concave trough depth (hC in [-28..0])
    float depthNorm = clamp(-hC / 28.0, 0.0, 1.2);
    // Keep top/left slopes deep in shadow while letting bottom/right slopes gleam with soft satin roll
    float slopeLit = smoothstep(-0.18, 0.55, dot(N, normalize(vec3(-0.62, 0.62, 0.48))));
    float ao = mix(1.0, mix(0.12, 0.58, slopeLit), pow(depthNorm, 1.15));
    color = ambient * ao + color * mix(1.0, mix(0.18, 1.18, slopeLit), pow(depthNorm, 1.3));

    // Directional anodized satin specular lift along the sunlit curved bottom & right skate-ramps
    if (uShowCross > 0.5 && uIsMobile < 0.5) {
      float dxCss = abs(pxCss.x - resCss.x * 0.5);
      float dyCss = abs(pxCss.y - resCss.y * 0.5);
      float curveMask = smoothstep(0.03, 0.34, depthNorm) * (1.0 - smoothstep(0.72, 1.04, depthNorm));
      float bevelSheen = pow(max(dot(N, normalize(vec3(-0.56, 0.60, 0.56))), 0.0), 2.8);
      color += vec3(0.068, 0.046, 0.165) * curveMask * bevelSheen * 1.35;

      // Subtle shaded falloff strictly on the upper/left curved slopes (opposing top-left key light)
      float shadowSlope = smoothstep(0.06, -0.45, dot(N, normalize(vec3(-0.6, 0.6, 0.52))));
      color *= mix(1.0, 0.24, shadowSlope * smoothstep(0.04, 0.52, depthNorm));

      // Razor-clean narrow obsidian seam floor right at the very bottom of the skate-ramp groove
      float dSeam = min(dxCss, dyCss);
      float seamCore = smoothstep(0.5, 2.4, dSeam);
      color *= mix(0.05, 1.0, seamCore);
    }

    // Subtle directional spatial gradient giving noble depth across the slab (keeps Q4 rich & open)
    float keySpot = exp(-length((uv - vec2(0.22, 0.22)) * vec2(1.05, 1.25)) * 1.45);
    float q4Spot = exp(-length((uv - vec2(0.74, 0.72)) * vec2(1.1, 1.3)) * 1.35);
    color += vec3(0.028, 0.016, 0.072) * keySpot * ao;
    color += vec3(0.022, 0.015, 0.064) * q4Spot * ao;

    // Subtle edge vignette grounding the outer viewport perimeter (keeps center & Q4 crisp)
    vec2 vUvCentered = (uv - 0.5) * 2.0;
    float edgeVig = 1.0 - smoothstep(0.88, 1.55, length(vUvCentered * vec2(0.92, 0.98))) * 0.28;
    color *= edgeVig;

    // Crisp 2% micro-grain finish in linear tone space (tactile anodized metal, zero gradient banding)
    color += (grain - 0.5) * 0.007;

    // Soft ACES-inspired filmic tonemap + linear-to-sRGB encode
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = clamp(color, 0.0, 1.0);
    color = pow(color, vec3(1.0 / 2.2));

    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Fullscreen WebGL PBR anodized violet-indigo backdrop with true 3D heightmap normals
 * and concave skate-ramp cross divider. Gracefully falls back to CSS if WebGL fails.
 */
export default function PbrBackdrop({ showCross = false }: PbrBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const showCrossRef = useRef(showCross);
  showCrossRef.current = showCross;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const opts: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    };

    const gl =
      (canvas.getContext('webgl2', opts) as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl', opts) as WebGLRenderingContext | null);

    if (!gl) {
      setWebglReady(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setWebglReady(false);
      return;
    }

    gl.useProgram(program);

    // Fullscreen triangle (faster & seam-free vs two triangles)
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, 'uResolution');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uShowCross = gl.getUniformLocation(program, 'uShowCross');
    const uIsMobile = gl.getUniformLocation(program, 'uIsMobile');
    const uDpr = gl.getUniformLocation(program, 'uDpr');

    // Detect software WebGL (SwiftShader/llvmpipe) to keep CPU usage responsive
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);
    } catch {
      isSoftwareGl = false;
    }

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cssW = 1;
    let cssH = 1;
    let renderW = 1;
    let renderH = 1;
    let currentDpr = 1;

    const resize = () => {
      cssW = Math.max(1, window.innerWidth);
      cssH = Math.max(1, window.innerHeight);
      currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      renderW = Math.round(cssW * currentDpr);
      renderH = Math.round(cssH * currentDpr);
      if (canvas.width !== renderW || canvas.height !== renderH) {
        canvas.width = renderW;
        canvas.height = renderH;
      }
      gl.viewport(0, 0, renderW, renderH);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();
    const minFrameMs = isSoftwareGl ? 120 : 16;

    const drawFrame = (now: number) => {
      const elapsedSec = reduceMotion ? 0 : (now - startTime) * 0.001;
      gl.uniform2f(uResolution, renderW, renderH);
      gl.uniform1f(uTime, elapsedSec);
      gl.uniform1f(uShowCross, showCrossRef.current ? 1.0 : 0.0);
      gl.uniform1f(uIsMobile, cssW < 1024 ? 1.0 : 0.0);
      gl.uniform1f(uDpr, currentDpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastDraw = now;
    };

    // Draw first frame immediately so there's zero blank flash
    drawFrame(performance.now());

    const loop = (now: number) => {
      if (!document.hidden && now - lastDraw >= minFrameMs) {
        drawFrame(now);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    if (!reduceMotion) {
      rafId = window.requestAnimationFrame(loop);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId) window.cancelAnimationFrame(rafId);
      setWebglReady(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="pbr-backdrop"
      data-webgl={webglReady ? 'active' : 'fallback'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#120c26]"
    >
      {/* Graceful CSS fallback underneath / when WebGL unavailable */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_115%_95%_at_18%_14%,#2d1d66_0%,#19113b_42%,#0e0922_76%,#090616_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_82%_at_84%_86%,rgba(78,52,184,0.34)_0%,rgba(34,22,86,0.16)_46%,transparent_76%)]" />

      {webglReady && (
        <canvas
          ref={canvasRef}
          data-testid="pbr-shader-canvas"
          className="absolute inset-0 z-10 block h-full w-full"
        />
      )}

      {/* CSS fallback cross trough only if WebGL fails */}
      {!webglReady && showCross && (
        <div className="hidden lg:block">
          <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#04020a]" />
          <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#04020a]" />
        </div>
      )}
    </div>
  );
}
