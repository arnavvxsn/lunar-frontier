# Apollo · The Moon Landings

A browser-based Apollo campaign for junior astronauts. Fly all six crewed lunar landings from Apollo 11 through Apollo 17, explore their landing sites, and bring the crews home. Apollo 13 is a playable emergency and return between the Apollo 12 and Apollo 14 landings.

## Play locally

Use Node.js 22.12+ or 24+.

```sh
npm ci
npm run dev
```

Open the local address Vite prints and choose **Start Apollo 11**. **Continue Story** resumes your saved checkpoint. **Mission timeline** shows each crew, landing site, and historical record. Completed missions can be replayed without changing the campaign save. Choose **Settings** to switch graphics presets.

Use **WASD** or the arrow keys in flight and on the surface. During final descent, **Space** selects a slower descent rate and **Shift** selects a faster one. P66 holds that rate. On Apollo 17, use **X** or the cockpit’s engine stop button at lunar contact. On the Moon, **Space** hops, **E** opens the nearby activity, **F** switches cameras, and **L** locks or releases the mouse. Drag to look with the pointer unlocked. The mobile layout provides flight buttons, a movement joystick, and a Hop button.

Run `npm run build` for a static production build or `npm run preview` to play that build locally.

## History and assets

NASA’s flight records, press kits, lunar surface journals, and original photographs inform the reconstruction. Descent controls, surface distances, and EVA schedules are compressed for play. The game uses React, TypeScript, Three.js, and Vite.

- [Campaign research and landing reference table](docs/apollo-program.md)
- [Final playtest and historical notes](docs/apollo-final-playtest.md)
- [Reconstruction and verification report](docs/apollo-authenticity-verification.md)
- [Expedition equipment and terrain references](docs/apollo-expeditions.md)
- [Apollo 11 reconstruction](docs/apollo-11-story.md)
- [Astronaut model credits](src/trainer/apollo/story/assets/README.md)
- [Cinematic sources](src/trainer/apollo/story/CinemaSources.md)
