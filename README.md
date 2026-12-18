# Knot Check

[Try Knot Check](https://assortedfantasy.github.io/knot-check/) to see how two small choices affect the way your shoelaces hold.

Pick a shoe and follow the hands. When the animation pauses, choose the sketch that matches how you usually cross the laces, then do the same with the two loops. The finished bow shows whether the two crossings balance each other.

- Use the flip button to switch between tying your own shoe and tying someone else's.
- Scrub through the motion or tap the speed setting to slow it down.
- Revisit either choice to see how changing one crossing affects the bow.

The demonstration uses the two-loop or “bunny ears” method. The 3D animation illustrates typical knot behavior. Lace material and tension also affect how quickly a real bow loosens.

## Run locally

Serve this directory over HTTP and open the site in a browser with WebGL 2. For example, run `python3 -m http.server 8000` and visit [localhost](http://localhost:8000/). All assets are included.

## References and credits

- [Ian Fieggen’s two-loop shoelace knot](https://www.fieggen.com/shoelace/twoloopknot.htm)
- [The roles of impact and inertia in the failure of a shoelace knot](https://pmc.ncbi.nlm.nih.gov/articles/PMC5415684/)
- [Three.js](vendor/LICENSE) and the [DM Sans](vendor/dm-sans-LICENSE), [Manrope](vendor/manrope-LICENSE) and [Caveat](vendor/caveat-LICENSE) fonts are included with their licenses.

## License

Knot Check is available under the [MIT License](LICENSE). The bundled Three.js library and fonts retain their own licenses, linked above.
