# Lunar Frontier

Lunar Frontier is a browser game for ages 7–12 built for the [2026 NASA Space Apps Junior Astronaut Mission Trainer challenge](https://www.spaceappschallenge.org/2026/challenges/junior-astronaut-mission-trainer/). Run Shackleton Outpost for six shifts, keep a four-person crew safe, and send at least three research samples to Earth.

## Run locally

Use Node 22.12+ or 24+.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Use `npm run build` for a static build. The game runs without an account, a key, or live data requests.

## Explore the outpost

Choose **Explore in 3D** to orbit the full base and inspect any of the nine stations. Confirming a decision moves the camera to the affected station and plays its action. After the animation, a full-screen recap shows resource changes, samples, and the upcoming shift. Choose **Next shift** to continue, or **Back to outpost** and **Replay action** to watch again. Choose **Illustration** to keep playing with the original view. The mission also works on devices without WebGL.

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

The storm scenarios use archived GOES proton observations for May 10, 2024 at 14:05 UTC and May 13, 2024 at 14:00 UTC. Those are times when the observed flow of protons with energies above 10 MeV crossed 10 proton flux units, as reported by NASA CCMC. Each observation provides the trigger for a fictional lunar storm shift. The site, exposure scores, resource changes, and mission timing are training values. The outpost artwork is a generated concept illustration. The interactive 3D scene is a fictional model of the same base. [NASA CCMC GOES observation analysis](https://ccmc.gsfc.nasa.gov/publicData/workshops/2024/presentations/20240606_Thursday_AM/10_Whitman_SPHINX_SEPVAL_Thurs20240606.pdf), [NASA DONKI weekly report](https://kauai.ccmc.gsfc.nasa.gov/DONKI/view/Alert/30944/1).
