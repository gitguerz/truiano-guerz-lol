// Matt Truiano: the page draws a violet stencil from each photo; the lamp shows the real tattoo under it.
const $ = s => document.querySelector(s);                              // short way to grab one element
const cv = $('#sheet'), ctx = cv.getContext('2d');                     // the canvas and its pen
const hint = $('#hint'), cap = $('#cap'), num = $('#num'), light = $('#light'); // the words we change
const calm = matchMedia('(prefers-reduced-motion: reduce)');           // did the visitor ask for less motion?
const say = t => { if (hint.textContent !== t) hint.textContent = t; }; // only write new text, so screen readers don't repeat
const pieces = [                                                       // the five pieces: file and description
  ['images/piece1.jpg', 'Rat and roses, upper arm.', 'a rat among red roses on an upper arm'],
  ['images/piece2.jpg', 'Skull and chrysanthemum, forearm.', 'a skull inside an orange chrysanthemum on a forearm'],
  ['images/piece3.jpg', 'Reaper and roses, shoulder.', 'a hooded skull reaper with red roses on a shoulder'],
  ['images/piece4.jpg', 'Heron, ribs.', 'a white heron with a flower along the ribs'],
  ['images/piece5.jpg', 'Tiger, upper arm.', 'a tiger with flowers on an upper arm']
];
let photo, stencil, at = 0, lamp = null, full = 0, anim = 0;           // current photo, its stencil, which piece, lamp spot, how lit (0-1), animation id

function size() {                                                      // match the canvas to its shown size
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); // shown size and pixel density, capped at 2
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); // sharp on phones without wasting memory
}
function makeStencil(img) {                                            // turn a photo into violet lines on paper
  const w = cv.width, h = cv.height, c = document.createElement('canvas'); // a canvas the same size, off screen
  c.width = w; c.height = h; const x = c.getContext('2d');             // its pen
  cover(x, img, w, h);                                                 // draw the photo filling it
  const src = x.getImageData(0, 0, w, h), s = src.data, g = new Float32Array(w * h); // pixels, and room for brightness
  for (let i = 0; i < w * h; i++) g[i] = s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11; // brightness of each pixel
  const out = x.createImageData(w, h), o = out.data;                   // the stencil we build
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { // every pixel but the edges
    const i = y * w + xx;                                              // its index
    const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1]; // left-right change (Sobel)
    const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1]; // up-down change
    const k = Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 70) / 160)); // strong edges become ink, weak ones fade out
    o[i * 4] = 239 - (239 - 75) * k; o[i * 4 + 1] = 230 - (230 - 46) * k; o[i * 4 + 2] = 214 - (214 - 131) * k; o[i * 4 + 3] = 255; // paper blended to violet
  }
  x.putImageData(out, 0, 0); return c;                                 // the finished stencil
}
function cover(x, img, w, h) {                                         // draw an image filling w×h, cropped like object-fit: cover
  const s = Math.max(w / img.width, h / img.height);                   // scale to fill
  x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); // centered
}
function draw() {                                                      // paint one frame
  const w = cv.width, h = cv.height;                                   // canvas size
  ctx.drawImage(stencil, 0, 0);                                        // the stencil underneath
  ctx.save(); ctx.globalAlpha = full; cover(ctx, photo, w, h); ctx.restore(); // the whole photo, as lit as "Light it up" made it
  if (lamp && full < 1) {                                              // the lamp's circle of light
    const r = Math.min(w, h) * .24;                                    // its size
    ctx.save(); ctx.beginPath(); ctx.arc(lamp.x, lamp.y, r, 0, Math.PI * 2); ctx.clip(); cover(ctx, photo, w, h); ctx.restore(); // photo inside the circle
    const glow = ctx.createRadialGradient(lamp.x, lamp.y, r * .7, lamp.x, lamp.y, r); // soft edge of the light
    glow.addColorStop(0, 'rgba(255,240,200,0)'); glow.addColorStop(1, 'rgba(255,240,200,.35)'); // warm rim
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lamp.x, lamp.y, r, 0, Math.PI * 2); ctx.fill(); // draw the rim
  }
}
function load(i) {                                                     // show piece i as a stencil
  at = i; full = 0; lamp = null; cancelAnimationFrame(anim);           // reset the lamp and any fade
  const [file, name, alt] = pieces[i];                                 // its details
  const img = new Image(); img.src = file;                             // load the photo
  img.onload = () => { photo = img; size(); stencil = makeStencil(img); draw(); }; // build its stencil once it's here
  cap.textContent = name; num.textContent = i + 1;                     // caption and count
  cv.setAttribute('aria-label', `Stencil ${i + 1} of 5: ${alt}. Move the lamp to see the finished tattoo.`); // screen readers hear what's drawn
  light.textContent = 'Light it up'; say('Move the lamp over the stencil.'); // buttons and hint back
}
function point(e) {                                                    // where the pointer is, in canvas pixels
  const r = cv.getBoundingClientRect();                                // canvas position on screen
  return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; // scaled to canvas pixels
}
cv.addEventListener('pointermove', e => { if (!photo) return; lamp = point(e); draw(); say('That’s the finished piece under the light.'); }); // the lamp follows the mouse or finger
cv.addEventListener('pointerdown', e => { if (!photo) return; lamp = point(e); draw(); }); // a tap puts the lamp there
cv.addEventListener('pointerleave', () => { lamp = null; if (photo) draw(); });    // the lamp goes out when you leave
light.addEventListener('click', () => {                                // show the whole piece, or back to stencil
  const to = full >= 1 ? 0 : 1, from = full, t0 = performance.now();  // fade toward lit or back
  cancelAnimationFrame(anim);                                          // stop any fade in progress
  light.textContent = to ? 'Back to the stencil' : 'Light it up';     // the button flips
  say(to ? `${pieces[at][1]} Drawn the morning of the appointment.` : 'Move the lamp over the stencil.'); // what you're looking at
  if (calm.matches) { full = to; return draw(); }                     // less motion: no fade
  (function step(t) { const k = Math.min(1, (t - t0) / 900); full = from + (to - from) * k; draw(); if (k < 1) anim = requestAnimationFrame(step); })(t0); // a short fade, then it stops
});
$('#next').addEventListener('click', () => load((at + 1) % pieces.length)); // next piece, wrapping to the first
let wide = innerWidth;                                                 // the width the canvas was built for
addEventListener('resize', () => { if (innerWidth === wide || !photo) return; wide = innerWidth; size(); stencil = makeStencil(photo); draw(); }); // rebuild on width changes only (phone toolbars change the height)
load(0);                                                               // start with the first piece
