# The shadow under the telescope

A bright floor tile faces the sun. Will it receive any direct sunlight? The normal can tell you the angle of the light. To find out whether the dome blocks it, you need a second view of the mesh.

In this extension to lesson 30, build a shadow map for Hilltop Observatory and use it to light the scene. Then create an artifact deliberately and correct it with the equation of a plane. The project includes seven functions to implement, fourteen checks and a working example you can compare with your own image. It runs on a CPU with C++17 and the standard library.

## First render

Run the commands from the directory containing this README, inside `shadows`. Keep the parent directory in place. Its geometry and rendering headers are shared with this workshop.

```sh
c++ -std=c++17 -O2 -DREFERENCE main.cpp -o preview
./preview soft 768 0.1 -42
c++ -std=c++17 -O2 -DREFERENCE checks.cpp -o reference-checks
./reference-checks
```

Expect `14/14 passed` at the end. Open the three P3 images in a PPM viewer. Each new run writes the same filenames. Save copies if you want side-by-side comparisons.

| Image | Read it as | What to look for |
| --- | --- | --- |
| `sun.ppm` | A square orthographic view from the light | Nearest surfaces appear lighter. Black means no surface was recorded. |
| `visibility.ppm` | Direct light reaching each camera-visible surface | White means clear, black means blocked and gray means partial coverage. Blue marks the sky. |
| `shadow.ppm` | The shaded 800 × 500 view | A long telescope shadow reaches right across the checkerboard. The unblocked dome faces stay bright. |

The two camera outputs average four subpixel samples. Even the one-tap mode can therefore show gray along a silhouette. The sky is the original decorative gradient and moon. The directional sun used for the lighting is separate from the moon.

### Four views of the same scene

The command takes four optional arguments in this order. Defaults are `soft 768 0.1 -42`.

| Argument | Choices | Effect |
| --- | --- | --- |
| Mode | `off`, `raw`, `hard`, `soft` | No attenuation, uncorrected nine-tap filter, corrected single tap, corrected nine-tap filter |
| Map size | Integer 32–1024 | Texels across the light image |
| Bias | 0–20 | Depth tolerance as a multiple of one texel's world width |
| Orbit | −360 to 360 | Camera angle in degrees |

A texel is one cell of the light image. A tap is a lookup at one cell. The `off` mode still builds the light image so you can check the first pass independently.

```sh
./preview off
./preview raw
./preview hard
./preview soft
```

Look at the front of the dome and the floor left of the building. In raw mode both can appear striped even in direct sunlight. To isolate the cause, compare the visibility images first. At the default size, bias and orbit, these are useful probes. Numbers refer to one grayscale channel of the resolved visibility image with the top-left pixel at (0,0). Small differences at boundaries are possible.

| Pixel | Off | Raw | Hard | Soft |
| --- | ---: | ---: | ---: | ---: |
| Dome (370,243) | 255 | about 149 | 255 | 255 |
| Open floor (128,414) | 255 | about 106 | 255 | 255 |
| Shadow (624,372) | 255 | 0 | 0 | 0 |

To find a pixel in the text file, skip three header lines, then count pixels from zero in row order. The RGB triple at (624,372) occupies line `4 + 372*800 + 624 = 298228`, counting file lines from one. In the shaded image the same tile changes from roughly (68,86,100) to (39,51,61). Ambient light and haze keep a fully blocked surface visible.

## Set up your workshop

Edit `starter.hpp`. Replace only the `unfinished(...)` calls. The starter builds immediately and reports the missing step when a test reaches it. Recompile after each edit. The following commands run just the first group.

```sh
c++ -std=c++17 -O2 checks.cpp -o checks
./checks 1
```

Use group numbers 1 through 7 for the functions and 8 for integration. Omit the number to run all checks. To render with your own shadow code, compile without `-DREFERENCE`.

```sh
c++ -std=c++17 -O2 main.cpp -o shadow
./shadow soft
```

By default both versions use the parent kit's `complete.hpp` for the earlier lessons. To use your finished `raster.hpp` instead, add `-DUSE_MY_RENDERER` to the compiler command. The two flags are independent. The separate `answer.hpp` contains the finished shadow functions. You can keep that file shut until a test surprises you.

### How the passes meet

```text
world mesh ──► light view ──► nearest linear z at every texel
     │                                      │
     └──────► camera view ──► winning q      │
                                  │          │
                            world point      │
                                  │          │
                           light position ──► compare depths
                                                   │
                                      direct light fraction
                                                   │
                                        shade, fog, resolve
```

Read `support.hpp` first. Its `walk` function reuses the original half-pixel centers, snapped vertices, top-left rule and incremental edge walk. A callback receives x, y and the three weights in the same corner order you passed in. If the walker has to reverse a winding, it swaps the weights back. This detail keeps slopes and UVs attached to their corners.

The camera pass in `pass.hpp` already handles clipping, projection, depth, material and fog. Your functions provide the missing information about the sun. The two views deliberately use different depth conventions.

| View | Projection | Stored number | Initial value | Winner |
| --- | --- | --- | --- | --- |
| Camera | Perspective | q = 1/z | 0 | Larger q |
| Sun | Orthographic | Linear light-space z | Positive infinity | Smaller z |

## 1. Point a parallel camera toward the origin

The sun's rays are parallel in this model. Moving a point along a ray should leave the light image's x and y unchanged. Use `unit(sun.toward) * sun.distance` as the light eye. Call the original `view` with that eye and target (0,0,0). It returns a point p in a coordinate system where positive z points into the scene.

An orthographic projection gives every depth the same scale. There are `size / sun.span` texels per world unit. Offset the image center by that scale times p.x horizontally and minus that scale times p.y vertically. Return ordinary p.z as the third coordinate. Do not apply the perspective division from lesson 11.

**Predict first.** Take a sun toward (0,0,−1) at distance 10, span 8 and map size 16. A point at (−2,1,−3) projects to (4,6,7). Moving it to (−2,1,3) leaves (4,6) unchanged and gives depth 13. Run `./checks 1`.

The supplied mesh fits within a sphere of radius 9 about the origin. The light plane at distance 16 therefore stays outside the whole mesh, and the 18-unit image covers it. This lets the first pass omit near clipping for this particular scene. For a larger scene fit the image to its bounds. Like the parent camera helper, this basis assumes a nonvertical viewing direction.

## 2. Fill a depth texel

Implement `stamp`. The walker guarantees an in-bounds texel. Compute the weighted sum of the three light depths and keep the smaller of that sum and the existing entry at `y*map.size+x`. The map starts at positive infinity. Leave all other cells alone.

Why interpolate z directly here? Orthographic projection drops the depth coordinate after a linear transformation. Over a non-edge-on triangle, depth is a plane of the form `z = ax + by + c`. Barycentric interpolation reproduces that plane. Perspective division in the camera pass is why that view needs reciprocal depth.

**Trace.** Three depths 2, 6 and 10 at weights ¼, ¼ and ½ give 7. An incoming 10 loses to 7. A later 2 wins. Run `./checks 2`.

## 3. See every face from the sun

Construct a local `DepthMap map(size)`. Fetch each triangle from the mesh in world space. Invoke `projectSun` for its three positions, storing the results in a, b and c. The supplied `xy` adapter makes each position usable by the shared coverage routine. It leaves camera q unused.

```cpp
walk(xy(a), xy(b), xy(c), size, size, [&](int x, int y, Weights w) {
    // Call your stamp function with this texel, weights and light points.
});
```

The bracketed ampersand lets this small function use the surrounding map and points by reference. The walker calls it immediately for covered samples. Return the finished map. Include faces hidden from the viewing camera, since even an off-screen object can cast a shadow.

**Check.** Two coincident 4 × 4 plate footprints at depths 8 and 12 must yield sixteen entries at depth 8 under either submission order. The second test in `./checks 3` uses a reversed triangle with changing depth to catch swapped weights. After this step, running your own driver writes `sun.ppm` before reporting any remaining camera steps.

## 4. Recover a point from the camera

The depth buffer already tells us which surface wins each camera sample. Use it to reconstruct that surface's world position. Let F be the unit forward vector from eye to target, R the normalized cross product of world up with F, and U the cross product of F with R. These are the same axes used by `view`.

Rearrange the two pinhole equations at pixel center (x+½,y+½).

```text
z  = 1 / q
dx = (x + 0.5 − width/2) z / focal
dy = (height/2 − y − 0.5) z / focal
P  = eye + R dx + U dy + F z
```

Use real halves for odd dimensions. The signs of the two vertical offsets undo the screen's downward y axis. The pass calls this function only after a positive q wins.

**Check.** With eye (0,0,−5), target (0,0,0), dimensions 5 × 3, focal 4 and q=¼, pixel (3,0) reconstructs (1,1,−1). Run `./checks 4`. The tilted-camera test sends the result through the original projector and expects the exact sample center back.

## 5. Compare before averaging

Project the reconstructed world point into the light image. The camera driver already supplies that light point as p. In `visibility`, a point outside the image returns 1. For a point inside, take the floor of x and y to locate its cell. Inspect the square from −radius through +radius in each direction. Count an out-of-bounds neighbor as lit. Use `indexOf` to check before reading.

For this first version ignore the slope parameter. Count a tap as lit when `p.z <= stored + bias`. A missing depth is infinite, so this rule also leaves empty texels lit. Divide the count by the number of taps using floating-point division. This technique is called percentage-closer filtering.

**Experiment.** Suppose eight taps store depth 4 and one stores depth 10. For depth 7 and zero bias, just one comparison passes. The correct visible fraction is 1/9. Averaging the depths first would give 4⅔, yielding a completely blocked sample. Run `./checks 5`. One test places the kernel at a corner where five of nine taps fall outside.

The driver converts the command-line bias to a world-space depth tolerance. At the defaults a texel spans 18/768 units and the bias is 0.1 times that, or 0.00234375 units. Apply it once in the comparison. Increasing it helps nearby values agree but can make a shadow detach from its caster.

## 6. Shadow only the direct contribution

The lesson 23 light function already includes the ambient 0.25. Subtract this ambient term, scale the remaining direct contribution by the visible fraction and add ambient back. For full light 0.85 and half visibility, the result should be 0.55. The tile pattern and fog still apply afterward.

Run `./checks 6`. Rebuild your driver and try `./shadow off` and `./shadow raw`. Both modes bypass step 7. Look for stripes across the dome. This is self-shadowing, often called shadow acne. A surface can falsely block itself because the depth was measured at a slightly different position.

## 7. Correct a sloping receiver

Start with a surface whose light-space depth increases by 0.5 per column and 0.25 per row. These nine entries all lie on it.

```text
7.25   7.75   8.25
7.50   8.00   8.50
7.75   8.25   8.75
```

At the center, comparing 8 against every entry with zero bias gives five passing taps. All nine should pass, since this is one uninterrupted plane. Predict the receiver's depth at each tap's own center. The expected depth for texel (i,j) is

```text
p.z + slope.dx (i + 0.5 − p.x) + slope.dy (j + 0.5 − p.y)
```

Use this expected depth in step 5's comparison. The default zero slope preserves the earlier tests. In `receiverSlope`, subtract a from both b and c to form two light-space displacement triples (x1,y1,z1) and (x2,y2,z2). The plane has to agree with both displacements.

```text
x1 dx + y1 dy = z1
x2 dx + y2 dy = z2
```

Multiply the first equation by y2 and the second by y1, then subtract to eliminate dy. For dy, eliminate dx instead. Both quotients use the determinant `x1*y2 − x2*y1`. If its magnitude is below 1e−9, return zero slopes to avoid dividing by an almost edge-on area. Use the continuous projected coordinates, keeping signs for reversed winding.

**Check.** The corrected plane now passes all nine taps. Replace the center depth with a real blocker at 2 and the fraction becomes 8/9. Run `./checks 7`, then `./checks 8` to check the observatory itself. Finish with the entire suite and render `./shadow soft`. A lit dome should lose its false stripes while the long shadow on the ground remains.

## Investigations after the build

1. **Map resolution.** Compare `./shadow hard 64` and `./shadow hard 512`. The width of one cell on the ground in light-image coordinates shrinks from 0.28125 to 0.03515625 world units. The depth array contains 64 times as many entries. On a system with eight-byte doubles it grows from 32 KiB to 2 MiB. Look for stair steps along the telescope's shadow.
2. **Bias sweep.** Compare `./shadow soft 256 0`, `./shadow soft 256 0.1` and `./shadow soft 256 8`. At the largest setting the tolerance is 0.5625 world units. Thin casters can lose contact shadows. Find the smallest bias that clears visible flicker on your machine while keeping the window frames attached.
3. **Move only the camera.** Run `./shadow soft 512 0.1 -42` and save the light image, then repeat at 70°. The two `sun.ppm` files should be identical, while the visibility images change. Try moving map construction outside a loop over camera poses. Regenerate it only when the mesh, sun or map settings change.
4. **Find a ray by hand.** Start at floor point (1.8,0,2.4) and add 0.6 times (−3,5,−4). The ray reaches (0,3,0), inside the dome. A direct-light test must be blocked. Try (−2.8,0,−3.2) instead. Its ray heads away from the building. Both predictions appear in integration group 8.
5. **Change the filter.** Add a radius-two mode. The comparison count per shaded sample rises from nine to 25. On a fully covered plane with one isolated blocked tap, visibility rises from 8/9 to 24/25. The broader footprint can blur away thin shadows. It approximates an edge filter, while realistic penumbra width also depends on the light's extent and the distance between blocker and receiver.

The map records only the nearest opaque depth per texel. Very thin geometry can fall between texel centers. The local plane correction extrapolates beyond a face near its boundary and can include neighbors from unrelated surfaces. These limitations explain why changing resolution, bias and filter width affects different parts of the same picture.
