# TWINWAVES: THE DIGITAL FRONTIER

A first-person explorable 3D world portfolio for **TwinWaves Digital**, Kerala, India.

The entire website is a neon-lit cyberpunk Kerala at night. You spawn on a wet road in the rain, the TwinWaves Tower glowing in the distance. There is no navigation, no hero section, no scrolling page — you walk. Six buildings surround a central plaza, and each one is a different service. Walk through a door and the world hands you that category's portfolio.

```
              🏔️  MISTY MOUNTAINS  (fog-layered, silhouetted by lightning)
        ~~~~~~~~  GLOWING BACKWATERS  ~~~~~~~~
   🏠 HOUSEBOAT        ◻ LENS CUBE         🏠 HOUSEBOAT
    [HOMESTAY]        [PHOTOGRAPHY]        [RESTAURANT]

                 🗼 TWINWAVES TOWER
                  (about + contact)

   🏛️ GOPURAM                             💅 CRYSTAL SALON
    [CLINICS]                               [BEAUTY]

                 🛣️  WET NEON ROAD
                  ▲ you spawn here
```

---

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

Node 22+. No API keys, no accounts, no asset downloads — the world builds and runs offline.

**Controls** — `WASD` / arrows to move, `Shift` to sprint, mouse to look, `E` or walk through a door to enter a building, `Esc` to step back outside. On a phone: joystick bottom-left, tilt or drag to look, tap the prompt to enter.

---

## Tech

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router), TypeScript |
| 3D | Three.js r175 + React Three Fiber + drei |
| Physics | Cannon-ES |
| Post-processing | `@react-three/postprocessing` — bloom, DOF, chromatic aberration, vignette |
| Animation | GSAP 3 + ScrollTrigger |
| State | Zustand |
| Audio | Web Audio (procedural) with a Howler.js sample layer |
| UI | Tailwind CSS v4 |
| Deploy | GitHub Pages (static export) or Vercel |

---

## How it's put together

```
index.js                  project entry / manifest (re-exports the world)
app/
  page.tsx                loads the world client-side; ships a <noscript> offer
  building/[slug]/        deep-linkable standalone interiors, one per service
components/
  world/                  scene, rain, water, buildings, tower, player, camera
  hud/                    mini-map, proximity tooltip, controls, mobile joystick
  loading/                the Kerala map loader
  interiors/              six code-split showcases
hooks/                    movement, gyroscope, building proximity
shaders/                  glass, rain, neon glow, water ripple
store/worldStore.ts       world state
lib/worldConfig.ts        single source of truth for layout + all content
keys.env                  environment variables (public config, no secrets)
info.gitignore            readable twin of .gitignore
```

**`lib/worldConfig.ts` is the file to edit.** Building positions, colours, prices, portfolio copy, Malayalam labels and the WhatsApp number all live there, and the 3D scene, mini-map, proximity system and interiors all read from it. Move a building there and it moves everywhere.

### Things worth knowing

**Nothing is downloaded.** There are no `.glb` models, no HDRIs, no textures. Every building is generated geometry, the palm silhouettes and neon signs are painted into a `<canvas>` at runtime, and the reflection environment is built from coloured light panels baked into a cube map. That is what keeps a world this dense inside a 554 kB first load.

**Malayalam neon.** Malayalam needs conjunct formation and vowel reordering that SDF text libraries built around Latin get wrong. Signs are rendered through the browser's own text engine into a canvas, then used as a texture — perfect shaping, and it still passes through the bloom pass and lights the scene.

**Rain is one draw call.** 10,000 instanced drops (3,000 on mobile) whose fall, wind shear, wrapping and culling all happen in the vertex shader. JavaScript writes three uniforms per frame. Rain density rises as you approach the backwaters, and drops pick up colour from the nearest neon sign.

**Audio is synthesised, not sampled.** Rain that genuinely responds to rain intensity, thunder fired by the same event that flashes the lightning, Kerala night insects pitched up 20%, footsteps that change between wet asphalt and a wooden dock, and a distinct ambient bed per building. Nothing to download, and no loop point ever becomes audible. Drop real recordings into `public/audio/` and the Howler layer crossfades the synthesised version out.

**Custom shaders apply their own fog.** Three.js only injects fog into its own materials. Every shader in `shaders/` reads `FOG_DENSITY` from `lib/worldConfig.ts` — if you change the scene fog, change it there or the water and glass will stop matching the world.

### Two deliberate departures from the build brief

1. **Reflections use planar reflection, not SSR.** The brief asks for a screen-space reflection pass on the wet ground. SSR was removed from `@react-three/postprocessing` v3, and for a single flat plane it is the wrong tool anyway — it cannot reflect anything off-screen, which here means the signs above the frame and the tower beacon overhead. `MeshReflectorMaterial` renders a real mirrored pass with blur and rain distortion, reflects everything, and costs less. Disabled on mobile, as specified.

2. **The contact form has no server.** The site deploys as static files to a CDN edge, and a form that silently posts into a void is worse than no form. Submitting composes the enquiry into a WhatsApp message — the channel the studio actually answers on — with an email fallback. The particle burst and the "we'll WhatsApp you within 24 hours" confirmation still fire, and they are true when they do.

The brief also specifies `.jsx` filenames in its file tree while the master prompt says "TypeScript throughout". This build is TypeScript; each file's header comment names its counterpart from the brief.

### Accessibility and fallbacks

A visitor whose browser cannot run WebGL gets `NoWebGLFallback` — the same services, prices and contact details as an ordinary page. Visitors without JavaScript get a `<noscript>` version of the offer. A 3D portfolio that shows nothing on an old phone is a portfolio that loses the client on the old phone.

---

## Publishing

### GitHub Pages

`.github/workflows/deploy.yml` builds a static export and publishes it on every push to the default branch. To turn it on: **Settings → Pages → Source → GitHub Actions**. The workflow sets `NEXT_PUBLIC_BASE_PATH` to the repository name automatically, so the site works at `https://<owner>.github.io/<repo>/`. If you point a custom domain at the repo, delete that line — custom domains serve from the root.

### Vercel

Import the repository; `vercel.json` handles the rest. It pins the deploy region to Mumbai (`bom1`), the closest edge to the audience.

### Anywhere else

```bash
NEXT_OUTPUT_MODE=export npm run build   # → ./out, a plain static site
```

---

## Performance

| Metric | Target | Where it lands |
| --- | --- | --- |
| First Load JS | < 800 kB | **554 kB** |
| Rain particles | 10,000 / 3,000 mobile | as specified, one draw call |
| Interiors | code-split | separate chunk each, fetched during the fly-in |
| Static export | — | 3.3 MB total, fonts included |

Mobile drops the planar reflection, halves the bloom resolution, coarsens the water mesh, and cuts particle counts.

---

## Contact

**TwinWaves Digital** — Kerala, India
WhatsApp **7034525123** · Parttimebros@gmail.com
