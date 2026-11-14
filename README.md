# Lunar Frontier

Lunar Frontier is a browser game for ages 7–12 built for the [2026 NASA Space Apps Junior Astronaut Mission Trainer challenge](https://www.spaceappschallenge.org/2026/challenges/junior-astronaut-mission-trainer/). Run Shackleton Outpost for six shifts, keep a four-person crew safe, and send at least three research samples to Earth.

## Run locally

Use Node 22.12+ or 24+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` for a static build. The game requires no account or API key. It can play offline once the files are available.

## Explore the outpost

Choose a scenario on the title screen and select **Start mission** for a skippable fly-in to full-screen helmet view. Press **T** or tap **Tablet** for your briefing, outpost status, mission plan and tools. The tablet lowers when you confirm so you can see the outpost respond. Use **View** or **V** to switch to the orbital camera. Each shift has one optional task. Select its marker in the scene or open the task from the briefing. A completed check saves three simulated power points in the current shift’s forecast and recap. The mission can also be played with the illustrated fallback on devices without WebGL.

**Field data** links archived NASA observations and hardware records, including the LRO illumination map, Diviner temperatures, ISS water recovery, Veggie LED wavelengths, Apollo 11 samples, and the JPL mean lunar distance. Practice controls and power savings use training values.

## Helmet view and impact defense

Walk Shackleton Outpost at suit height, or press **View** or **V** to switch cameras. Use **WASD** or the **arrow keys**, drag to look, press **Space** to hop, hold **Shift** to run, and press **E** at a nearby station. On touchscreens, use the joystick, look pad, Hop, and Run. The simulated suit ID opens the habitat, greenhouse and lunar lander. Board the lander, walk to its avionics console and press **E** to zoom into the display and bring backup power online. Nearby astronauts give a different hint for each shift. Use the headset control for optional suit, machinery and radio sounds. Ridge-shadow shifts can start with the helmet lamp on, and the Night drill previews the darkness at any point. Suit telemetry is a training display.

Open **Impact lab → Sandbox** to set a rock’s mass or size, composition, speed, approach angle and target. Launch it, explore the estimates, or replay the strike. **Radar → Start impact defense mission** starts a fresh six-shift run with response choices, equipment damage and repair schedules. Research credits unlock radar, a shield wall and self-sealing materials. The ordinary missions remain available under **Missions**.

The game uses NASA’s lunar surface gravity of 1.62 m/s² and computes kinetic energy from (½mv²). The rest of the impact model uses simplified classroom rules. The sandbox compresses visual scale and time, and defenses use fictional warning lead times and resource costs. [NASA Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) · [NASA lunar impact monitoring](https://www.nasa.gov/meteoroid-environment-office/about-lunar-impact-monitoring/)

## Historical storm missions

The title screen offers the May 2024 Gannon Storm and September 2017 particle storm, using NASA CCMC’s public DONKI SEP API. The game bundles the corresponding GOES record as a fallback so the briefing works when the API is unavailable. The August 1972 Apollo-era storm and March 1991 proton event use published NASA archive material. Event dates and instruments are historical. Shift order, power costs and crew exposure are fictional training values. [NASA DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) · [NASA historical solar proton plots](https://science.nasa.gov/wp-content/uploads/2023/04/4_Solar_Energetic_Particle_Radiation_Hazard_TylkTAGGED.pdf)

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
