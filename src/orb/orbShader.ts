/*
  The XIAR orb's look, as a shader. It is drawn on one sphere and has four layers, from the back to the front:

    digits   blue 0s and 1s that rain down, seen through a fisheye lens (large in the middle, squeezed toward the rim)
    ripples  while she speaks, rings leave the centre of the globe and travel out to the shell; each ring is how loud her voice was
             at the moment it left, so a loud word makes a bright ring and silence makes none
    bars     a ring of voice bars around the middle of the shell, rising and falling with the sound (low voices on one side, high on the other)
    glass    a bright rim, a window reflection and a dark edge, so the globe reads as a glass ball

  Nothing here is a colour or a size of its own: they all arrive as uniforms from the design tokens (see XiarOrb.tsx).
*/

export const HISTORY = 32
export const BARS = 24
export const TOP_BARS = 6

export const orbVertex = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vObject;
  void main() {
    vNormalView = normalize(normalMatrix * normal);
    vObject = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const orbFragment = /* glsl */ `
  precision highp float;
  #define HISTORY ${HISTORY}
  #define BARS ${BARS}
  #define TOP_BARS ${TOP_BARS}
  #define SPIKES 9
  #define SPIKE_SPACING 0.349
  #define SPIKE_HALF_WIDTH 0.1745
  uniform float uTime;
  uniform float uLevel;
  uniform float uHistory[HISTORY];
  uniform float uBars[BARS];
  uniform float uTop[TOP_BARS];
  uniform vec2 uGaze;
  uniform float uPixelRatio;
  uniform float uScanPitch;
  uniform float uScanLit;
  uniform float uScanDim;
  uniform float uBarGlow;
  uniform vec3 uBarLit;
  uniform float uDiamondMin;
  uniform float uDiamondMax;
  uniform float uRippleOpacity;
  uniform float uColumns;
  uniform float uRippleSeconds;
  uniform float uRings;
  uniform vec3 uDeep;
  uniform vec3 uDigits;
  uniform vec3 uRipple;
  uniform vec3 uBarColor;
  uniform vec3 uCore;
  uniform vec3 uGlass;
  uniform sampler2D uGlyphs;
  varying vec3 vNormalView;
  varying vec3 vObject;

  const float PI = 3.14159265;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  // the voice level that left the centre "age" (0 = just now, 1 = the oldest we remember), smoothly between samples
  float past(float age) {
    float at = clamp(age, 0.0, 1.0) * float(HISTORY - 1);
    int i = int(floor(at));
    int j = min(i + 1, HISTORY - 1);
    return mix(uHistory[i], uHistory[j], fract(at));
  }

  void main() {
    vec3 n = normalize(vNormalView);
    vec2 face = n.xy;                                   // where on the face of the globe we are, from -1 to 1
    float rim0 = clamp(length(face), 0.0, 1.0);         // 0 in the middle of the face, 1 at the rim (used by the glass)

    // everything inside the globe is centred on the core, and the core looks toward the mouse: the middle moves a little that way
    vec2 centre = uGaze * 0.42;
    float reach = 1.0 + length(centre);
    vec2 p = face - centre;
    float d = clamp(length(p) / reach, 0.0, 1.0);       // 0 at the core, 1 at the farthest rim

    // ---- the water: how loud she was when each ring left the core (the ring at d left d * uRippleSeconds ago)
    float spoken = past(d);
    float phase = (d - uTime / uRippleSeconds) * uRings * 2.0 * PI;
    float wave = sin(phase);                            // the height of the water at this spot
    float slope = cos(phase);                           // how steep it is here: steep water catches the light
    float swell = spoken * (1.0 - d * 0.4);

    // ---- digits in streams that run from the rim in to the core, seen through a fisheye lens.
    // Across the globe the streams are angles; along a stream the distance is ln(tan(angle / 2)) (a map of the ball that keeps every 0 and 1
    // square on its surface), so the digits are large at the rim and shrink toward the core like a tunnel.
    float theta = asin(d);                              // the angle between this spot and the core
    float along = log(max(tan(theta * 0.5), 0.0001)) + wave * swell * 0.11;   // the waves push the digits in and out, like a ripple on water
    float turn = atan(p.y, p.x) / (2.0 * PI) + 0.5 + slope * swell * 0.004;
    float spokeAt = turn * uColumns;
    float spoke = floor(spokeAt);
    float speed = 0.5 + 1.3 * hash(vec2(spoke, 3.0));
    float u = along * uColumns / (2.0 * PI) + uTime * speed;   // moving the pattern like this makes the digits flow inward
    vec2 cell = vec2(spoke, floor(u));
    vec2 inside = vec2(fract(spokeAt), fract(u));
    float which = step(0.5, hash(cell + floor(uTime * 0.5 * hash(cell)) * 7.0));
    float glyph = texture2D(uGlyphs, vec2((inside.x + which) * 0.5, inside.y)).r;
    float lit = step(0.28, hash(cell + 11.0));
    // a bright head to each stream, fading into a tail behind it
    float head = fract(u * 0.12 + hash(vec2(spoke, 9.0)));
    float tail = 0.25 + 0.75 * pow(head, 2.0);
    float nearCore = smoothstep(0.05, 0.16, d);         // the very middle is left to the glowing core
    // where the water is steep it catches the light: the digits there turn from blue toward pink and flare up
    float caught = clamp(abs(slope) * swell * 1.6, 0.0, 1.0) * uRippleOpacity;
    vec3 digitColour = mix(uDigits, uRipple, caught * 0.7);
    vec3 digits = digitColour * glyph * lit * tail * nearCore * (0.95 + 0.9 * uLevel + 1.6 * caught);

    // ---- a soft shine on the water itself, so the rings read as water and not as paint
    float crest = pow(max(wave, 0.0), 6.0) * swell;
    vec3 ripples = uRipple * crest * 0.55 * uRippleOpacity;

    // ---- the core: a soft red eye that glows brighter as she speaks and turns toward the mouse
    float disc = smoothstep(0.2, 0.04, d);
    float halo = exp(-d * 5.0);
    vec3 core = uCore * (disc * (0.7 + 0.8 * uLevel) + halo * (0.25 + 0.6 * uLevel));
    core += vec3(1.0) * pow(disc, 3.0) * 0.25 * (0.4 + uLevel);

    // ---- two layers of voice meters across the middle of the shell; they stand still on the face of the globe
    // Both analysers lie on the shell and turn with the core: the shell is turned (left-right, then up-down) so the spot the core looks toward
    // becomes the front, and everything below is measured on the turned shell. When the core looks at the mouse, the analysers go with it.
    vec3 look = vec3(centre, sqrt(max(0.0, 1.0 - dot(centre, centre))));
    float lookLon = atan(look.x, look.z);
    float lookLat = asin(clamp(look.y, -1.0, 1.0));
    vec3 turned = vec3(vObject.x * cos(lookLon) - vObject.z * sin(lookLon), vObject.y, vObject.x * sin(lookLon) + vObject.z * cos(lookLon));
    vec3 shell = vec3(turned.x, turned.y * cos(lookLat) - turned.z * sin(lookLat), turned.y * sin(lookLat) + turned.z * cos(lookLat));
    float lonRad = atan(shell.x, shell.z);                             // 0 facing the core, positive to the right
    float bandFade = smoothstep(0.0, 0.25, shell.z + 0.1);                 // fades toward the sides, where the band turns away

    // back layer: a row of red diamonds that lie on the shell itself, like a skin: they are measured round the globe (the way across) and up
    // from its middle line (the way up), so they curve with the glass and narrow where the shell turns away. Each keeps a fixed width with
    // straight edges running up and down to a point; the voice only stretches the top and bottom points.
    float lat = abs(asin(clamp(shell.y, -1.0, 1.0)));                // how far up or down the shell this spot is, in radians
    float body = 0.0;
    for (int i = 0; i < SPIKES; i += 1) {
      float middle = (float(i) - (float(SPIKES) - 1.0) * 0.5) * SPIKE_SPACING;          // where this diamond's middle sits round the globe, in radians
      float voiceAt = (abs(middle) / (2.0 * PI) + 0.5) * float(BARS);                    // the voice meter band that lies behind that spot
      int v0 = int(floor(voiceAt)) % BARS;
      int v1 = (v0 + 1) % BARS;
      float voice = mix(uBars[v0], uBars[v1], fract(voiceAt));
      float flicker = 0.8 + 0.2 * hash(vec2(float(min(i, SPIKES - 1 - i)), floor(uTime * 14.0)));   // the same for a diamond and its mirror, and small, so the order below always holds
      // tallest at the two ends and shorter and shorter toward the middle (the same for a diamond and its mirror)
      int place = min(i, SPIKES - 1 - i);
      float most = place == 0 ? 1.0 : place == 1 ? 0.82 : place == 2 ? 0.65 : place == 3 ? 0.48 : 0.32;   // the most each can grow, in radians
      float drive = 0.55 * uLevel + 0.45 * voice;                                        // mostly how loud she is, a little of the band behind it
      float grown = clamp(drive * 2.0, 0.0, 1.0);                                        // 0 at rest, 1 when stretched as far as it goes
      float reach = 0.07 + most * grown * flicker;                                       // how far its top and bottom points reach, in radians
      float seen = mix(uDiamondMin, uDiamondMax, grown);                                 // barely visible at rest, nearly (never fully) visible at full stretch
      float edge = abs(lonRad - middle) / SPIKE_HALF_WIDTH + lat / reach;                // below 1 inside the diamond
      body = max(body, smoothstep(1.0, 0.9, edge) * seen);
    }
    // the same fine horizontal lines as the hero panel's background: a line, then no line, over and over, down the diamonds
    float row = mod(gl_FragCoord.y / uPixelRatio, uScanPitch) / uScanPitch;
    float scan = mix(uScanDim, 1.0, step(row, uScanLit));
    vec3 spikes = uBarColor * body * scan * bandFade;

    // front layer: six bars, each the same size as before, standing across the face of the globe
    float deg = lonRad * 180.0 / PI;                                   // 0 facing us
    float place = (deg + 37.5) / 15.0;                                 // the bars sit side by side, 15 degrees apart, from -37.5 to +37.5
    float k = floor(place + 0.5);
    float inRow = step(-0.5, k) * step(k, float(TOP_BARS) - 0.5);
    float across = ((deg + 37.5) - k * 15.0) / 15.0 + 0.5;             // 0 to 1 over a bar's 15 degree slot
    float height = uTop[int(clamp(k, 0.0, float(TOP_BARS - 1)))];
    float up = lat / 0.22;                                             // 0 at the middle line, 1 at the edge of the band (measured on the shell, so the bars curve with it)
    float segments = 7.0;
    float segment = floor(up * segments);
    float segmentGap = step(0.32, fract(up * segments));            // the space between one bar and the next (twice what it was)
    float barGap = step(0.14, across) * step(across, 0.86);
    float lampOn = step(segment / segments + 0.001, height);           // a bar is lit only while the voice reaches it; at rest none are lit
    // the two middle columns (3 and 4) always show their first bar above the middle line and its twin below it, even in silence
    lampOn = max(lampOn, step(abs(k - 2.5), 0.6) * step(segment, 0.5));
    float inBand = step(up, 1.0);
    float lamp = inRow * inBand * lampOn * segmentGap * barGap * bandFade;
    // a lit bar is a lighter red than the diamonds behind it, so it stands out on them; an unlit bar is not drawn at all
    // a lit bar is solid: its colour replaces whatever is behind it (it is not added on top), so it is fully visible
    vec3 barSolid = uBarLit;

    // ---- glass: bright rim, a window reflection, a dark edge
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    float window = pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 36.0);
    vec3 glass = uGlass * (rim * 0.55 + window * 0.9);
    float edgeDark = smoothstep(0.82, 1.0, rim0);

    vec3 colour = uDeep + digits + ripples + core + spikes;
    colour = mix(colour, barSolid, lamp);
    // a soft glow round the lit part of each column: strongest touching the bars, fading away with the distance (in degrees on the shell)
    float glowBars = 0.0;
    for (int c = 0; c < TOP_BARS; c += 1) {
      float litTop = max(uTop[c], (c == 2 || c == 3) ? 1.0 / segments : 0.0);          // how far up this column is lit (3 and 4 always have their first bar)
      float sideDeg = max(0.0, abs(deg - (float(c) * 15.0 - 37.5)) - 5.4);            // how far to the side of the column's lit width
      float upDeg = max(0.0, up - litTop) * 0.22 * 57.3;                              // how far above its highest lit bar
      glowBars += exp(-length(vec2(sideDeg, upDeg)) / uBarGlow) * step(0.001, litTop);
    }
    glowBars = min(glowBars, 1.0) * bandFade;
    colour += barSolid * glowBars * 0.45 * (1.0 - lamp);
    colour += glass;
    colour *= 1.0 - edgeDark * 0.45;
    gl_FragColor = vec4(colour, 1.0);
  }
`

/**
  The glass shell round the globe, and the circuit-board skin on it. The picture wraps the shell with its front in the middle; light travels
  along the traces toward the centre piece (louder while she speaks). It is added to what is behind it, so the glass stays see-through.
*/
export const shellFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uCircuit;
  uniform float uTime;
  uniform vec3 uGlass;
  uniform float uLevel;
  uniform float uOpacity;
  uniform vec2 uGaze;
  varying vec3 vNormalView;
  varying vec3 vObject;
  const float PI = 3.14159265;
  void main() {
    vec3 n = normalize(vNormalView);
    float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.5);
    float window = pow(max(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0), 60.0);
    float glassAlpha = clamp(rim * (0.5 + 0.3 * uLevel) + window * 0.45, 0.0, 1.0);

    // the skin turns with the eye: the shell is turned so the spot the eye looks toward becomes the front, where the centre piece is
    vec2 c = uGaze * 0.42;
    vec3 look = vec3(c, sqrt(max(0.0, 1.0 - dot(c, c))));
    float lookLon = atan(look.x, look.z);
    float lookLat = asin(clamp(look.y, -1.0, 1.0));
    vec3 q = normalize(vObject);
    vec3 turned = vec3(q.x * cos(lookLon) - q.z * sin(lookLon), q.y, q.x * sin(lookLon) + q.z * cos(lookLon));
    vec3 p = vec3(turned.x, turned.y * cos(lookLat) - turned.z * sin(lookLat), turned.y * sin(lookLat) + turned.z * cos(lookLat));
    vec2 uv = vec2(0.5 + atan(p.x, p.z) / (2.0 * PI), 0.5 + asin(clamp(p.y, -1.0, 1.0)) / PI);
    vec4 board = texture2D(uCircuit, uv);
    float away = acos(clamp(p.z, -1.0, 1.0));               // how far from the centre piece, in radians
    // rings of light run in toward the centre piece along the traces
    float wave = pow(0.5 + 0.5 * sin((away * 2.2 + uTime * 0.7) * PI), 5.0);
    float lift = 1.0 + wave * (0.45 + 0.8 * uLevel);
    vec3 circuit = board.rgb * board.a * uOpacity * (0.7 + 0.25 * uLevel) * lift;

    gl_FragColor = vec4(uGlass * glassAlpha + circuit, 1.0);
  }
`
