# The brief behind Meridian Run

Selected competition prompts from the development conversation, edited for spelling and clarity.

> Build this version for the competition to the highest level possible. It's to showcase Astra 6.3.
>
> One circuit, two or three cars with full, in-depth customisation, the best race experience for mobile and desktop, and graphics that look like real life.
>
> Take full lead for this.

## Engineering interpretation

The following is a reusable summary of the implementation direction, not a verbatim transcript.

Build an independent browser racing game set in Port Meridian after a storm. Start the player behind five opponents on a single 3.31 km loop. Make one tap enough to race. Use a distance-sampled route for physics, opponent planning, geometry and the minimap. Give the three cars distinct bodies and handling. Let players orbit each build in a live garage and change the mechanical setup as well as the appearance. Reward a well-timed drift, a close pass and a good exit from a bend.

Render a city of lit windows, an illuminated bridge and a tunnel. Reflect the actual cars and city in broken patches of wet asphalt. Synthesise engine and tyre sound from the simulation. Give the player an interactive replay with several cameras. Let them pause, scrub back and take control in traffic, keeping practice separate from their timed result. Test assisted and less-assisted handling, including how a lap performs with no input.
