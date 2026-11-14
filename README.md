# Lunar Frontier

Lunar Frontier is a browser game for ages 7–12 built for the [2026 NASA Space Apps Junior Astronaut Mission Trainer challenge](https://www.spaceappschallenge.org/2026/challenges/junior-astronaut-mission-trainer/). Run Shackleton Outpost for six shifts, keep a four-person crew safe, and send at least three research samples to Earth.

## Run locally

Use Node 22.12+ or 24+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` for a static build. The game requires no account or API key. It can play offline once the files are available.

## Apollo 11 prologue

Start with **Apollo 11 · The Eagle**. Watch the powered approach and guidance alarm, then steer the final descent as Neil Armstrong. Use **WASD** or the **arrow keys** to steer, **Space** to slow the fall or gain altitude, and **Shift** for a quicker descent. Match the green landing area on the radar and settle at low speed. Touch controls and a radar-only fallback are also available. **Pause** freezes the descent. The terrain, flight controls, and alternate outcomes are a playable reconstruction. [NASA Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html)

## Play modes

From **Play**, pick **Base Survival** for the oxygen, greenhouse, and habitat checks, or **Field Expeditions** for a drill core, water ice, and the missing recorder. Amber markers and the watch assistant Buddy guide the current objective. The historical archive and Apollo 11 remain available below the two operations.

Press **T** to raise the left-wrist display. Press **V** to switch between the astronaut’s view and an exterior overview of Shackleton. Inside a cabin, the always-available **Exit** button returns you to the surface. Near the door, **E** does the same.

Earth uses NASA Goddard’s Blue Marble image. The sky depicts one plausible illumination geometry near Shackleton, with a low Sun and Earth near the horizon. [Blue Marble](https://science.nasa.gov/resource/blue-marble/) · [NASA SVS south-pole sky](https://science.nasa.gov/resource/earth-and-sun-from-the-moons-south-pole/)

## Explore the outpost

Choose a scenario on the title screen and select **Start mission** for a skippable fly-in to full-screen helmet view. Press **T** or tap **Watch** for your briefing, outpost status, mission plan and tools. The wrist hologram retracts when you confirm so you can see the outpost respond. Use **Base overview** or **V** to switch to the orbital camera. Each shift has one optional task. Select its marker in the scene or open the task from the briefing. A completed check saves three simulated power points in the current shift’s forecast and recap. The mission can also be played with the illustrated fallback on devices without WebGL.

**Field data** links archived NASA observations and hardware records, including the LRO illumination map, Diviner temperatures, ISS water recovery, Veggie LED wavelengths, Apollo 11 samples, and the JPL mean lunar distance. Practice controls and power savings use training values.

## Helmet view and impact defense

Walk Shackleton Outpost at suit height, or press **Base overview** or **V** to switch cameras. Use **WASD** or the **arrow keys**, drag to look, press **Space** to hop, hold **Shift** to run, and press **E** at a nearby station. On touchscreens, use the joystick, look pad, Hop, and Run. The simulated suit ID opens the habitat, greenhouse and lunar lander. Board the lander, walk to its avionics console and press **E** to zoom into the display and bring backup power online. Nearby astronauts give a different hint for each shift. Use the headset control for optional suit, machinery and radio sounds. Ridge-shadow shifts can start with the helmet lamp on, and the Night drill previews the darkness at any point. Suit telemetry is a training display.

Open **Impact lab → Sandbox** to set a rock’s mass or size, composition, speed, approach angle and target. Launch it, explore the estimates, or replay the strike. **Radar → Start impact defense mission** starts a fresh six-shift run with response choices, equipment damage and repair schedules. Research credits unlock radar, a shield wall and self-sealing materials. The ordinary missions remain available under **Missions**.

The game uses NASA’s lunar surface gravity of 1.62 m/s² and computes kinetic energy from (½mv²). The rest of the impact model uses simplified classroom rules. The sandbox compresses visual scale and time, and defenses use fictional warning lead times and resource costs. [NASA Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) · [NASA lunar impact monitoring](https://www.nasa.gov/meteoroid-environment-office/about-lunar-impact-monitoring/)

## Rover and station tasks

Press **E** near a machine to open its watch task list. The **Station tasks** tab also lists work by location. For the three remote sites, drive the rover into tool range and then use the onsite terminal. Each completed field job adds one research sample. The shelter countdown stays active while you work.

Board from **Rover garage**, hold **W** or **Up** for two seconds for forward drive, or **S** or **Down** for four seconds for reverse. Release to coast. **E** gets you out at low speed. Tracks fade over 20 seconds. Crashes, hard landings, and nearby defense impacts damage the rover. Stop and open the garage to repair its wiring, fuse, coolant, or tire.

To carry friends, open **Rover garage → Multiplayer seats** and exchange an invite and a reply for each seat. The host runs the driving simulation. Passengers have their own wrist watch displays and can repair a stopped rover. Direct connections need a network that permits peer-to-peer traffic. Solo play also lets you seat the four simulated crew members.

## Historical storm missions

The menu contains nine historical events, from the 1859 Carrington Event to the 2024 Gannon Storm. NASA CCMC’s public DONKI API supplies records for September 2017, October 2021, and May 2024, with bundled copies for offline play. The 2012 mission imagines the storm that missed Earth on a different trajectory. The fictional Shackleton missions use simulated warning windows, exposure scores, reserves, and equipment effects. The menu also displays a UTC clock and displays the latest timestamped NOAA GOES observation near Earth when available. [NASA DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) · [NOAA GOES data](https://www.spaceweather.gov/products/goes-proton-flux)

Choose **Training** to play at your own pace with emergency recall. **Mission** uses real-time storm deadlines, and **Commander** has shorter windows, tighter reserves, and harsher exposure penalties. After the warning cutscene, start the countdown and confirm a crew order on the wrist watch or at the shelter. When time runs out, the crew attempts a late evacuation. Running out of air or exceeding the simulated exposure limit can end the run with crew losses.

## Demo for judging

Choose **First light**, then pick **Explore the ridge**, **Fill the air tanks**, **Finish the crop**, **Shelter the whole crew**, **Finish the last samples**, and **Ask Earth to compress it**. Follow the board after each choice. Compare the bigger battery drain from growing food with the power recovered during repair, and watch the extra round trip during the final upload. This route sends four samples.

The **Early warning** scenario moves the storm one shift earlier and gives the outpost a tighter battery budget. Replay it to see how the order of events changes which trade-offs work.

## Science used in the game

| System | How it affects play | Source |
| --- | --- | --- |
| Solar power | Ridge shadows stop charging and increase reliance on stored power. | [NASA Lunar South Pole environment](https://www.nasa.gov/reference/moonbase-environment/) |
| Life support | The crew uses oxygen each shift. Running the oxygen maker draws from the same battery as the lab and shelter. | [NASA’s ISS life-support systems](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/) |
| Shielding | Reinforcing the shelter costs power up front and reduces simulated exposure in the storm. Staying inside can delay research. | [NASA’s lunar radiation protection](https://science.nasa.gov/science-research/heliophysics/how-nasa-will-protect-astronauts-from-space-radiation-at-the-moon/) |
| Food | The grow lights spend power early to finish an existing crop. Fresh greens reduce the repair shift’s simulated food-heating load. | [NASA Open Science Data Repository Veggie hardware record](https://osdr.nasa.gov/bio/repo/data/hardware/1397) |
| Communication | The radio models about 1.28 seconds each way. Asking for a smaller upload adds a round trip and costs extra oxygen in the simulation. | [NASA’s communication-latency paper](https://ntrs.nasa.gov/api/citations/20240007214/downloads/NDE%20Needs%20to%20Enable%20Deep%20Space%20Exploration.pdf) |

The original First Light and Early Warning training scenarios use archived GOES proton observations from May 10, 2024 at 14:05 UTC and May 13, 2024 at 14:00 UTC. NASA CCMC reports those times for when proton flux above 10 MeV crossed 10 proton flux units. The cockpit’s backup power contributes six simulated power points during the solar alert. The outpost artwork is a generated concept illustration. The interactive 3D scene is a fictional model of the same base. [NASA CCMC GOES observation analysis](https://ccmc.gsfc.nasa.gov/publicData/workshops/2024/presentations/20240606_Thursday_AM/10_Whitman_SPHINX_SEPVAL_Thurs20240606.pdf), [NASA DONKI weekly report](https://kauai.ccmc.gsfc.nasa.gov/DONKI/view/Alert/30944/1).
