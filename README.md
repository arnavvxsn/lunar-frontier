# Lunar Frontier

Lunar Frontier is a browser game for ages 7–12 built for the [2026 NASA Space Apps Junior Astronaut Mission Trainer challenge](https://www.spaceappschallenge.org/2026/challenges/junior-astronaut-mission-trainer/). Replay Apollo 11 and historical solar storms, or spend three days running a future Moon base and exploring nearby field sites.

## Run locally

Use Node 22.12+ or 24+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` for a static build. The game requires no account or API key. It can play offline once the files are available.

## Apollo 11

Choose **Play → Past Events → Apollo 11 · Eagle**. See Eagle undock from Columbia, watch the powered approach and guidance alarm, and steer the final descent as Neil Armstrong. After landing, continue to the surface epilogue. Use **WASD** or the **arrow keys** to steer, **Space** to slow the fall or gain altitude, and **Shift** for a quicker descent. Match the green landing area on the radar and settle at low speed. Touch controls and a radar-only fallback are also available. **Pause** freezes the descent. The terrain, flight controls, and alternate outcomes are a playable reconstruction. [NASA Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html)

## Play modes

- **Past Events** lets you fly the final descent of Apollo 11 or investigate nine real space-weather events. Each weather chapter has three illustrated scenes, two playable activities, and a debrief with primary sources. Finish a chapter to unlock its optional six-shift Shackleton drill.
- **Future Base** gives you three quick crew checks and one field mission per day. Recover a drill core, sort water ice, and find a missing flight recorder. You can ride with the crew or drive the rover yourself. Follow the amber trail and use the onsite terminal.

Press **T** to raise the left-handheld tablet. Press **V** to switch between the astronaut’s view and an exterior overview of Shackleton. Inside a cabin, the always-available **Exit** button returns you to the surface. Near the door, **E** does the same.

Earth uses NASA Goddard’s Blue Marble image. The sky depicts one plausible illumination geometry near Shackleton, with a low Sun and Earth near the horizon. [Blue Marble](https://science.nasa.gov/resource/blue-marble/) · [NASA SVS south-pole sky](https://science.nasa.gov/resource/earth-and-sun-from-the-moons-south-pole/)

## Explore the outpost

The handheld tablet opens after the skippable base arrival and shows your **Next step**. Open **Crew** to see supplies. **More** contains the rover garage, science, and help. Historical storm shifts have optional station tasks. Each completed task saves three simulated power points in that shift. The illustrated fallback keeps both modes playable on devices without WebGL.

**Field data** links archived NASA observations and hardware records, including the LRO illumination map, Diviner temperatures, ISS water recovery, Veggie LED wavelengths, Apollo 11 samples, and the JPL mean lunar distance. Practice controls and power savings use training values.

## Helmet view and impact defense

Walk Shackleton Outpost at suit height, or press **Base overview** or **V** to switch cameras. Use **WASD** or the **arrow keys**, drag to look, press **Space** to hop, hold **Shift** to run, and press **E** at a nearby station. On touchscreens, use the joystick, look pad, Hop, and Run. The simulated suit ID opens the habitat, greenhouse, lunar lander, storm shelter, and rock lab. The cabins share their walls, hatches, windows, and fixtures with their exterior models. Board the lander, walk to its avionics console and press **E** to zoom into the display and bring backup power online. Nearby astronauts give a different hint for each shift. Use the headset control for optional suit, machinery and radio sounds. Ridge-shadow shifts can start with the helmet lamp on, and the Night drill previews the darkness at any point. Suit telemetry is a training display.

Open **Impact lab → Sandbox** to set a rock’s mass or size, composition, speed, approach angle and target. Launch it, explore the estimates, or replay the strike. **Radar → Start impact defense mission** starts a fresh six-shift run with response choices, equipment damage and repair schedules. Research credits unlock radar, a shield wall and self-sealing materials. Return to **Past Events** to choose another historical mission.

The game uses NASA’s lunar surface gravity of 1.62 m/s² and computes kinetic energy from (½mv²). The rest of the impact model uses simplified classroom rules. The sandbox compresses visual scale and time, and defenses use fictional warning lead times and resource costs. [NASA Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) · [NASA lunar impact monitoring](https://www.nasa.gov/meteoroid-environment-office/about-lunar-impact-monitoring/)

## Rover and station tasks

Press **E** near a machine to see its work. In Future Base, bring the rover into tool range and use the terminal at the day’s field site. In Past Events, the shelter countdown stays active while you work.

Board from **Rover garage**, hold **W** or **Up** for two seconds for forward drive, or **S** or **Down** for four seconds for reverse. Release to coast. **E** gets you out at low speed. Tracks fade over 20 seconds. Crashes, hard landings, and nearby defense impacts damage the rover. Stop and open the garage to repair its wiring, fuse, coolant, or tire.

To carry friends, open **Rover garage → Seats, crew link and repairs → Multiplayer seats** and exchange an invite and a reply for each seat. The host runs the driving simulation. Passengers have their own handheld tablet displays and can repair a stopped rover. Direct connections need a network that permits peer-to-peer traffic. Solo play also lets you seat the four simulated crew members.

## Historical weather chapters

The weather archive covers the 1859 Carrington Event through the 2024 Gannon Storm. Power a practice grid in Québec, point an instrument toward the 2012 eruption that missed Earth, or match measurements from Earth, the Moon and Mars. **Training** gives unlimited time. **Mission** gives 45 seconds per activity and **Commander** gives 25. The timer starts after a cutscene and retries are available. Captions, source links, simplified reconstructions and a still-image option keep each chapter readable.

The [chapter plan](docs/past-events-plan.md) lists the references for each historical story. NASA CCMC’s public DONKI API supplies observations for September 2017, October 2021, and May 2024. Bundled records are available offline. The atlas and tablet use practice values unless the screen names a historical observation.

After the debrief, select **Try a Moon-base drill** to apply the lesson at fictional Shackleton Outpost. The drill has its own simulated limits and uses the selected difficulty. On timed levels, order the crew to safety from the tablet or shelter before the countdown ends.

## Demo for judging

For the shortest demo, choose **Future Base**, make the three crew checks, and select **Ride with the crew**. Follow the amber marks at the drill and secure the core.

For a timed drill demo, complete **Past Events → Between Apollo Missions** with **Mission** difficulty. Choose **Try a Moon-base drill** and pick **Bank the sunlight**, **Fill the air tanks**, **Shelter the whole crew**, **Run the rock lab**, **Finish the last samples**, and **Send the full report**. This route sends four samples.

## Science used in the game

| System | How it affects play | Source |
| --- | --- | --- |
| Solar power | Ridge shadows stop charging and increase reliance on stored power. | [NASA Lunar South Pole environment](https://www.nasa.gov/reference/moonbase-environment/) |
| Life support | The crew uses oxygen each shift. Running the oxygen maker draws from the same battery as the lab and shelter. | [NASA’s ISS life-support systems](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/) |
| Shielding | Reinforcing the shelter costs power up front and reduces simulated exposure in the storm. Staying inside can delay research. | [NASA’s lunar radiation protection](https://science.nasa.gov/science-research/heliophysics/how-nasa-will-protect-astronauts-from-space-radiation-at-the-moon/) |
| Food | The grow lights spend power early to finish an existing crop. Fresh greens reduce the repair shift’s simulated food-heating load. | [NASA Open Science Data Repository Veggie hardware record](https://osdr.nasa.gov/bio/repo/data/hardware/1397) |
| Communication | The radio models about 1.28 seconds each way. Asking for a smaller upload adds a round trip and costs extra oxygen in the simulation. | [NASA’s communication-latency paper](https://ntrs.nasa.gov/api/citations/20240007214/downloads/NDE%20Needs%20to%20Enable%20Deep%20Space%20Exploration.pdf) |

The original First Light and Early Warning training scenarios use archived GOES proton observations from May 10, 2024 at 14:05 UTC and May 13, 2024 at 14:00 UTC. NASA CCMC reports those times for when proton flux above 10 MeV crossed 10 proton flux units. The cockpit’s backup power contributes six simulated power points during the solar alert. The outpost artwork is a generated concept illustration. The interactive 3D scene is a fictional model of the same base. [NASA CCMC GOES observation analysis](https://ccmc.gsfc.nasa.gov/publicData/workshops/2024/presentations/20240606_Thursday_AM/10_Whitman_SPHINX_SEPVAL_Thurs20240606.pdf), [NASA DONKI weekly report](https://kauai.ccmc.gsfc.nasa.gov/DONKI/view/Alert/30944/1).
