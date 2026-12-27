import { useEffect, useRef, useState } from 'react';
import type { PedestalGeometry } from '../lib/pedestalRelief';

interface PbrBackdropProps {
  /** Renders the true 3D concave skate-ramp cross trough along X=50% / Y=50% (home quadrant view) */
  showCross?: boolean;
  /** Optional convex anodized oval pedestal ridge + forked blade-ribs positioned below Q2's apertures */
  pedestal?: PedestalGeometry | null;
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
 * Evaluates a true heightmap H(x, y) where:
 * 1. Quadrant dividers curve smoothly downward along X=0.5 and Y=0.5 (concave cross bevels)
 * 2. The optional Q2 pedestal ridge rises smoothly UPWARD out of the flat slab as a
 *    sculpted, volumetric, subtly textured convex oval mound ("доп горка") with
 *    symmetrically forked, needle-tapering blade-ribs.
 * Uses the exact same obsidian-amethyst slab material so the bump emerges organically
 * from the background surface under the shared top-left studio key light.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uShowCross;
  uniform float uIsMobile;
  uniform float uDpr;

  uniform float uPedestalActive;
  uniform vec4 uPedestalMain;    // (centerX, spineY, leftForkX, rightForkX)
  uniform vec4 uPedestalTips;    // (leftTipX, rightTipX, forkHalfSpreadY, centerRadiusPx)
  uniform vec4 uPedestalRadii;   // (forkRadiusPx, tipRadiusPx, boundsLeft, boundsRight)
  uniform vec2 uPedestalYBounds; // (boundsTop, boundsBottom)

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

  // Polynomial smooth-max so forked ends flow organically out of the rounded pedestal body (0 on flat slab)
  float smax(float a, float b, float k) {
    float keff = min(k, max(0.0, min(a, b) * 2.0));
    if (keff <= 0.0001) return max(a, b);
    float h = clamp(0.5 + 0.5 * (b - a) / keff, 0.0, 1.0);
    return mix(a, b, h) + keff * h * (1.0 - h);
  }

  // Smooth rounded convex molding segment in CSS pixel space (broad arch crown, zero-slope base fillet)
  float evalTaperedRib(
    vec2 p, vec2 a, vec2 b,
    float rA, float rB, float hA, float hB
  ) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float baDot = dot(ba, ba);
    if (baDot <= 0.0001) return 0.0;
    float t = clamp(dot(pa, ba) / baDot, 0.0, 1.0);
    float d = length(pa - ba * t);
    float rad = mix(rA, rB, t);
    if (d >= rad) return 0.0;
    float u = d / max(rad, 0.001);
    float q = clamp(1.0 - u * u, 0.0, 1.0);
    float dome = q * q * (3.0 - 2.0 * q);
    return mix(hA, hB, t) * dome;
  }

  // Distance from pxCss to the central silver metallic inlay segment (stops strictly before forked edges)
  float evalSilverInlayDist(vec2 pxCss) {
    if (uPedestalActive < 0.5 || uIsMobile > 0.5) return 9999.0;
    float startX = uPedestalMain.z + 3.0;
    float endX = uPedestalMain.w - 3.0;
    if (endX <= startX) return 9999.0;
    float cx = clamp(pxCss.x, startX, endX);
    return length(pxCss - vec2(cx, uPedestalMain.y));
  }

  // Normalized convex pedestal height [0..1] (smooth base geometry for shadow/AO queries)
  float evalPedestalRaw(vec2 pxCss) {
    if (uPedestalActive < 0.5 || uIsMobile > 0.5) return 0.0;
    if (
      pxCss.x < uPedestalRadii.z - 18.0 ||
      pxCss.x > uPedestalRadii.w + 18.0 ||
      pxCss.y < uPedestalYBounds.x - 18.0 ||
      pxCss.y > uPedestalYBounds.y + 18.0
    ) {
      return 0.0;
    }

    float centerX = uPedestalMain.x;
    float spineY = uPedestalMain.y;
    float leftForkX = uPedestalMain.z;
    float rightForkX = uPedestalMain.w;

    float leftTipX = uPedestalTips.x;
    float rightTipX = uPedestalTips.y;
    float spreadY = uPedestalTips.z;
    float centerR = uPedestalTips.w;

    float forkR = uPedestalRadii.x;
    float tipR = uPedestalRadii.y;

    float hSpineL = evalTaperedRib(pxCss, vec2(centerX, spineY), vec2(leftForkX, spineY), centerR, forkR, 1.0, 0.92);
    float hSpineR = evalTaperedRib(pxCss, vec2(centerX, spineY), vec2(rightForkX, spineY), centerR, forkR, 1.0, 0.92);

    float hLeftUp = evalTaperedRib(pxCss, vec2(leftForkX, spineY), vec2(leftTipX, spineY - spreadY), forkR, tipR, 0.90, 0.52);
    float hLeftDown = evalTaperedRib(pxCss, vec2(leftForkX, spineY), vec2(leftTipX, spineY + spreadY), forkR, tipR, 0.90, 0.52);

    float hRightUp = evalTaperedRib(pxCss, vec2(rightForkX, spineY), vec2(rightTipX, spineY - spreadY), forkR, tipR, 0.90, 0.52);
    float hRightDown = evalTaperedRib(pxCss, vec2(rightForkX, spineY), vec2(rightTipX, spineY + spreadY), forkR, tipR, 0.90, 0.52);

    float spine = max(hSpineL, hSpineR);
    float leftArms = smax(hLeftUp, hLeftDown, 0.12);
    float rightArms = smax(hRightUp, hRightDown, 0.12);
    return clamp(smax(spine, smax(leftArms, rightArms, 0.05), 0.14), 0.0, 1.05);
  }

  // Full sculpted convex pedestal height in CSS px + clean precision milled 3D silver inlay channel
  // Mathematically pure smooth surface (zero blotchy noise displacement or scuff artifacts)
  float evalPedestalHeight(vec2 pxCss) {
    float rawH = evalPedestalRaw(pxCss);
    if (rawH <= 0.0001) return 0.0;

    // Deep, bold 3D protrusion (+30px) rising cleanly out of the background slab
    float baseRelief = rawH * 30.0;

    // Smooth 3D cylindrical bead + razor-clean milled seam channel for the inlaid silver metallic strip
    float dSilver = evalSilverInlayDist(pxCss);
    float silverRad = clamp(uPedestalTips.w * 0.18, 3.2, 4.6);
    float silverBead = 0.0;
    if (dSilver < silverRad) {
      float uS = dSilver / silverRad;
      silverBead = 2.1 * sqrt(max(0.0, 1.0 - uS * uS));
    }
    float seamGroove = exp(-pow((dSilver - (silverRad + 0.4)) / 0.6, 2.0)) * 1.1;

    return max(0.0, baseRelief + silverBead - seamGroove);
  }

  // Heightmap H(px) in CSS pixels; flat slab = 0.0, deep seam = -rampDepth, pedestal = +19.5..+21.3
  float evalHeight(vec2 pxCss) {
    float pedH = evalPedestalHeight(pxCss);

    if (uShowCross < 0.5 || uIsMobile > 0.5) return pedH;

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

    float crossH = -(profile * rampDepth) - microGroove * rampDepth * 0.35;
    return crossH + pedH;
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

    // Sub-pixel finite difference height sampling for razor-clean 4K 3D surface normals
    float eps = 0.5;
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

    float pedRaw = evalPedestalRaw(pxCss);
    float pedTexMask = smoothstep(0.04, 0.45, pedRaw);

    float dSilver = evalSilverInlayDist(pxCss);
    float silverRad = clamp(uPedestalTips.w * 0.18, 3.2, 4.6);
    float silverMask = (uPedestalActive > 0.5 && uIsMobile < 0.5)
      ? (1.0 - smoothstep(silverRad - 0.55, silverRad + 0.15, dSilver))
      : 0.0;
    float silverGroove = (uPedestalActive > 0.5 && uIsMobile < 0.5)
      ? exp(-pow((dSilver - (silverRad + 0.4)) / 0.6, 2.0)) * (1.0 - silverMask)
      : 0.0;

    // Subtle organic sheen + crisp 1px micro-grain (zero blotchy smudges on pedestal)
    float t = uTime * 0.14;
    float flowA = vnoise(uv * vec2(2.6, 2.2) + vec2(sin(t) * 0.45, cos(t * 0.7) * 0.35));
    float flowB = vnoise(uv * vec2(3.8, 3.1) - vec2(cos(t * 0.85) * 0.4, sin(t * 0.6) * 0.42));
    float grain = hash21(floor(pxPhys)); // crisp 1px anodized micro-grain
    float brushLine = hash21(vec2(floor(pxPhys.x * 0.18), floor(pxPhys.y))); // delicate brushed metal grain

    // Deep luxury obsidian-amethyst / gunmetal-indigo anodized titanium albedo (identical on slab & pedestal)
    vec3 baseIndigo = vec3(0.015, 0.010, 0.042);     // deep obsidian-indigo
    vec3 baseAmethyst = vec3(0.027, 0.016, 0.068);   // smoked royal amethyst
    vec3 baseSapphire = vec3(0.011, 0.020, 0.056);   // dark midnight sapphire

    float gradDiag = clamp(uv.x * 0.55 + uv.y * 0.45, 0.0, 1.0);
    vec3 albedo = mix(baseAmethyst, baseIndigo, gradDiag);
    albedo = mix(albedo, baseSapphire, smoothstep(0.32, 0.88, flowB) * 0.44);
    albedo += (flowA - 0.5) * vec3(0.008, 0.005, 0.019);

    // Clean matte-satin anodized finish on the pedestal body (silky uniform roughness, zero scuffs or glare)
    float slabMicroRough = (grain - 0.5) * 0.016 + (brushLine - 0.5) * 0.012;
    float pedMicroRough = (grain - 0.5) * 0.006;
    float microRough = mix(slabMicroRough, pedMicroRough, pedTexMask);
    float roughness = clamp(0.29 + microRough + (flowB - 0.5) * 0.032 + pedTexMask * 0.22, 0.18, 0.62);
    float metalness = mix(0.78, 0.34, pedTexMask);
    vec3 F0 = mix(vec3(0.04), albedo * 3.2 + vec3(0.030, 0.024, 0.058), metalness);
    F0 = mix(F0, albedo * 1.6 + vec3(0.008, 0.006, 0.018), pedTexMask * 0.84);

    // Slow-breathing directional KEY light from TOP-LEFT (cool studio softbox)
    vec3 keyDir = normalize(vec3(
      -0.58 + sin(t * 0.9) * 0.07,
      0.56 + cos(t * 0.75) * 0.06,
      0.58
    ));
    vec3 keyColor = vec3(0.76, 0.68, 1.24); // cool platinum-lavender studio key

    // Opposite secondary RIM / FILL light from BOTTOM-RIGHT (subtle dark amethyst wrap)
    vec3 rimDir = normalize(vec3(
      0.62 + cos(t * 0.65) * 0.08,
      -0.54 + sin(t * 0.8) * 0.07,
      0.58
    ));
    vec3 rimColor = vec3(0.26, 0.18, 0.58);

    // Crisp grazing overhead strip light catching bevel shoulders cleanly
    vec3 topDir = normalize(vec3(
      -0.16 + sin(t * 0.5) * 0.12,
      0.74,
      0.65
    ));
    vec3 topColor = vec3(0.30, 0.36, 0.74);

    // Combine PBR direct lighting
    vec3 color = vec3(0.0);
    color += evalLight(N, V, keyDir, keyColor, albedo, F0, roughness, metalness);
    color += evalLight(N, V, rimDir, rimColor, albedo, F0, roughness + 0.08, metalness);
    color += evalLight(N, V, topDir, topColor, albedo, F0, roughness + 0.04, metalness);

    // Deep studio obsidian ambient hemisphere
    float hemi = N.y * 0.5 + 0.5;
    vec3 ambient = mix(vec3(0.008, 0.005, 0.022), vec3(0.024, 0.016, 0.062), hemi) * (albedo * 4.4);

    // Ambient Occlusion strictly proportional to true concave trough depth
    float depthNorm = clamp(-hC / 28.0, 0.0, 1.2);
    float slopeLit = smoothstep(-0.18, 0.55, dot(N, normalize(vec3(-0.62, 0.62, 0.48))));
    float ao = mix(1.0, mix(0.08, 0.52, slopeLit), pow(depthNorm, 1.15));
    color = ambient * ao + color * mix(1.0, mix(0.14, 1.22, slopeLit), pow(depthNorm, 1.25));

    // Ultra-clean 4K matte-satin 3D pedestal shading + smooth 6-tap directional penumbra shadow
    if (uPedestalActive > 0.5 && uIsMobile < 0.5) {
      // Smooth 6-tap directional cast shadow falling downward-right onto the flat background slab (no double-step ghosting)
      float shadowAccum = 0.0;
      for (int i = 1; i <= 6; i++) {
        float fi = float(i);
        float sampleRaw = evalPedestalRaw(pxCss - vec2(2.4, 3.3) * fi);
        float w = (7.0 - fi) / 21.0;
        shadowAccum += sampleRaw * w;
      }
      float castShadow = clamp(shadowAccum - pedRaw * 0.90, 0.0, 1.0);
      float slabMask = 1.0 - smoothstep(0.04, 0.42, pedRaw);
      float shadowFactor = smoothstep(0.02, 0.50, castShadow) * slabMask;
      color *= mix(1.0, 0.14, shadowFactor);

      // Soft ambient contact occlusion hugging the entire pedestal base perimeter
      float contactRing = smoothstep(0.0, 0.16, shadowAccum) * (1.0 - smoothstep(0.05, 0.36, pedRaw)) * slabMask;
      color *= mix(1.0, 0.48, contactRing * 0.65);

      // Clean 3D directional curvature shading across the smooth convex mound (deep depth, zero glare)
      vec3 pedKey = normalize(vec3(-0.42, 0.80, 0.42));
      float pedNdotL = dot(N, pedKey);
      float pedLit = smoothstep(0.12, 0.86, pedNdotL) * smoothstep(0.03, 0.46, pedRaw);
      float pedShade = smoothstep(0.20, -0.44, pedNdotL) * smoothstep(0.03, 0.48, pedRaw);
      color *= mix(1.0, 0.24, pedShade);
      color *= mix(1.0, 1.62, pedLit * (1.0 - silverMask));
      color += albedo * 0.85 * pedLit * (1.0 - silverMask);

      // Crisp dark contact crease right where the bottom of the 3D pedestal meets the slab
      float skirtCrease = smoothstep(0.01, 0.10, pedRaw) * (1.0 - smoothstep(0.12, 0.34, pedRaw)) * smoothstep(0.14, -0.35, pedNdotL);
      color *= mix(1.0, 0.34, skirtCrease);

      // Precision dark milled channel framing the silver metallic inlay
      color *= mix(1.0, 0.18, silverGroove);

      // Pristine 4K brushed platinum-silver metallic inlay bar (zero smudges, zero blotchy tarnish)
      if (silverMask > 0.001) {
        float microHairline = (hash21(vec2(floor(pxPhys.x * 0.06), floor(pxPhys.y * 1.5))) - 0.5) * 0.012;
        vec3 silverAlbedo = vec3(0.28, 0.30, 0.34) + microHairline;
        vec3 silverF0 = vec3(0.72, 0.75, 0.80);
        float silverRough = 0.22;
        float silverMetal = 0.96;

        vec3 silverDirect = vec3(0.0);
        silverDirect += evalLight(N, V, keyDir, vec3(0.84, 0.86, 0.92), silverAlbedo, silverF0, silverRough, silverMetal);
        silverDirect += evalLight(N, V, rimDir, vec3(0.22, 0.24, 0.30), silverAlbedo, silverF0, silverRough + 0.08, silverMetal);
        silverDirect += evalLight(N, V, topDir, vec3(0.44, 0.47, 0.54), silverAlbedo, silverF0, silverRough + 0.04, silverMetal);

        float silverHemi = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 silverEnv = mix(vec3(0.06, 0.07, 0.09), vec3(0.32, 0.35, 0.40), silverHemi) * silverF0;
        vec3 silverColor = silverEnv + silverDirect;

        color = mix(color, silverColor, silverMask);
      }
    }

    // Precision platinum-amethyst specular sheen along sunlit bottom & right cross-bevel crests
    if (uShowCross > 0.5 && uIsMobile < 0.5) {
      float dxCss = abs(pxCss.x - resCss.x * 0.5);
      float dyCss = abs(pxCss.y - resCss.y * 0.5);
      float curveMask = smoothstep(0.03, 0.30, depthNorm) * (1.0 - smoothstep(0.72, 1.02, depthNorm));
      float bevelSheen = pow(max(dot(N, normalize(vec3(-0.56, 0.60, 0.56))), 0.0), 3.6);
      color += vec3(0.088, 0.074, 0.175) * curveMask * bevelSheen * 1.45;

      // Crisp metallic shoulder highlight right where flat slab turns down into the sunlit ramp
      float crestBand = exp(-pow((depthNorm - 0.085) / 0.045, 2.0));
      color += vec3(0.055, 0.052, 0.105) * crestBand * max(slopeLit, 0.15);

      // Deep shaded falloff strictly on upper/left curved slopes
      float shadowSlope = smoothstep(0.08, -0.42, dot(N, normalize(vec3(-0.6, 0.6, 0.52))));
      color *= mix(1.0, 0.18, shadowSlope * smoothstep(0.04, 0.52, depthNorm));

      // Razor-clean obsidian micro-groove at bottom of cross valley
      float dSeam = min(dxCss, dyCss);
      float seamCore = smoothstep(0.5, 2.3, dSeam);
      color *= mix(0.03, 1.0, seamCore);
    }

    // Subtle balanced focal pools (keeps Q1 logo & Q4 scanner richly anchored without milky wash)
    float keySpot = exp(-length((uv - vec2(0.22, 0.22)) * vec2(1.05, 1.25)) * 1.5);
    float q4Spot = exp(-length((uv - vec2(0.74, 0.72)) * vec2(1.1, 1.3)) * 1.45);
    color += vec3(0.018, 0.012, 0.048) * keySpot * ao;
    color += vec3(0.016, 0.012, 0.046) * q4Spot * ao;

    // Grounded architectural perimeter vignette
    vec2 vUvCentered = (uv - 0.5) * 2.0;
    float edgeVig = 1.0 - smoothstep(0.84, 1.52, length(vUvCentered * vec2(0.92, 0.98))) * 0.34;
    color *= edgeVig;

    // Crisp anodized micro-grain in linear space (keep pedestal silky smooth without blotches)
    color += ((grain - 0.5) * (0.0055 * (1.0 - pedTexMask * 0.45)) + (brushLine - 0.5) * (0.0025 * (1.0 - pedTexMask)));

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
 * Fullscreen WebGL PBR anodized violet-indigo backdrop with true 3D heightmap normals,
 * concave skate-ramp cross divider, and optional convex textured oval pedestal in Q2.
 */
export default function PbrBackdrop({ showCross = false, pedestal = null }: PbrBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const showCrossRef = useRef(showCross);
  showCrossRef.current = showCross;
  const pedestalRef = useRef<PedestalGeometry | null>(pedestal);
  pedestalRef.current = pedestal;
  const requestDrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    requestDrawRef.current?.();
  }, [pedestal, showCross]);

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

    const uPedestalActive = gl.getUniformLocation(program, 'uPedestalActive');
    const uPedestalMain = gl.getUniformLocation(program, 'uPedestalMain');
    const uPedestalTips = gl.getUniformLocation(program, 'uPedestalTips');
    const uPedestalRadii = gl.getUniformLocation(program, 'uPedestalRadii');
    const uPedestalYBounds = gl.getUniformLocation(program, 'uPedestalYBounds');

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
      currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.5);
      renderW = Math.round(cssW * currentDpr);
      renderH = Math.round(cssH * currentDpr);
      if (canvas.width !== renderW || canvas.height !== renderH) {
        canvas.width = renderW;
        canvas.height = renderH;
      }
      gl.viewport(0, 0, renderW, renderH);
    };

    resize();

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

      const ped = pedestalRef.current;
      if (ped && cssW >= 1024) {
        gl.uniform1f(uPedestalActive, 1.0);
        gl.uniform4f(uPedestalMain, ped.centerX, ped.spineY, ped.leftForkX, ped.rightForkX);
        gl.uniform4f(
          uPedestalTips,
          ped.leftTipX,
          ped.rightTipX,
          ped.forkHalfSpreadY,
          ped.centerRadiusPx
        );
        gl.uniform4f(
          uPedestalRadii,
          ped.forkRadiusPx,
          ped.tipRadiusPx,
          ped.bounds.left,
          ped.bounds.right
        );
        gl.uniform2f(uPedestalYBounds, ped.bounds.top, ped.bounds.bottom);
      } else {
        gl.uniform1f(uPedestalActive, 0.0);
        gl.uniform4f(uPedestalMain, 0, 0, 0, 0);
        gl.uniform4f(uPedestalTips, 0, 0, 0, 0);
        gl.uniform4f(uPedestalRadii, 0, 0, 0, 0);
        gl.uniform2f(uPedestalYBounds, 0, 0);
      }

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastDraw = now;
    };

    requestDrawRef.current = () => drawFrame(performance.now());

    const onResize = () => {
      resize();
      drawFrame(performance.now());
    };
    window.addEventListener('resize', onResize, { passive: true });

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
      requestDrawRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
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
