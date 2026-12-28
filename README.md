# After Rain · Meridian Run

[Race in the browser](https://after-rain-astra.taahirbhamjee.workers.dev/) · [Development brief](PROMPT.md)

![Five rivals pulling onto Meridian Bridge at sunset](grid.jpg)

One lap through Port Meridian, 2096. Pick the Nivalis 01, Vesper GT or Rook RS, build it in the garage and take on five rivals. No account, installation or download of vehicle models is required. This standalone competition edition was built with Astra 6.3 for NTVRLI World. The live commercial game and its account services are separate.

**Try this first.** Choose **Watch race**, scrub to the entrance of the illuminated arcade, slow the replay to quarter speed and choose **Take the wheel**. The race continues from that moment with the other drivers still in the middle of their decisions. Try another line without repeating the opening straight. You can do the same with a replay of your own lap. Practice finishes never replace personal bests.

## Driving

| Action | Desktop | Touch |
| --- | --- | --- |
| Steer | A / D or left / right | Tap or hold either arrow |
| Drift | Shift while turning | Hold Drift into a bend |
| Boost | Space or W | Hold Boost |
| Brake | S or down | Hold Brake |
| Change view | C | Camera |
| Pause | Escape | Pause |

Throttle is automatic. Sport helps you follow the road. Pro leaves more braking and steering to you. Slipstream, drift or skim past a rival to replenish nitrous. The wetter shoulders scrub speed. Garage changes are saved per model. Personal bests are separated by car and handling mode. Both stay in this browser.

## How it works

- **Route and physics** — route.js samples a closed three-dimensional spline by distance. drive.js advances the field at 120 fixed steps per simulated second. A backwards braking pass predicts corner speed from curvature, grip and stopping power. Five rivals plan passing lines and react to nearby cars. Every tuning option changes the driving model.
- **The road** — world.js reflects a second camera about the local road tangent. The asphalt shader samples its projected image through a multiscale roughness field. The car lights, spray, rain and wet line respond to driver state.
- **Cars and city** — car.js builds three bodies from cross sections and groups geometry by finish. district.js batches seeded facades, signs, bridge components, the arcade and harbour wheel. The city also has aerial traffic and moving trains. Textures and the environment map are generated at runtime.
- **Replay** — app.js keeps 20 snapshots per simulated second, sharing immutable tuning tables. Playback interpolates between snapshots. Takeover restores a complete snapshot, including boost charge, contacts and AI cooldowns. The rolling buffer retains at least the last 150 seconds on long runs. A show run uses simulated inputs through the same Race class.
- **Audio** — sound.js synthesises model-specific engine harmonics, boost, gear shifts, tyre noise and passing traffic with Web Audio. No audio samples or music are streamed.

## Local build

Use Node.js 22 or 24 and npm. Run `npm ci`, `npm test`, then `npm run build`. Serve only the generated `dist/` directory with a static server such as `python3 -m http.server 8080 --directory dist`. Open localhost on port 8080 in a browser with WebGL 2 enabled. Choose Economy in settings on slower devices.

The tests compare hands-off and controlled laps, contact bounds, finish order and tuning behaviour. They check the rating bounds for 177,147 model and mechanical combinations. These are simulation tests, not device performance measurements.

## Credits

After Rain and NTVRLI World by Taahir Bhamjee. Competition development with Astra 6.3. Three.js, Space Grotesk and Barlow Condensed are used under their respective licences, which ship in the build in licenses.txt. This repository contains the standalone competition project only. NTVRLI World and After Rain branding remain the property of their respective owners.
