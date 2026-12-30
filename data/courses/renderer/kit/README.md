# Hilltop Observatory

Build a C++17 renderer that turns indexed triangles into a plain PPM image. The program uses the standard library and runs without a window system. Open a terminal in the directory containing this README. The commands below use a POSIX shell and a C++17 compiler named `c++`.

## See the target

The kit includes a finished implementation so you can inspect a working scene even before starting lesson 1.

```sh
c++ -std=c++17 -O2 -DREFERENCE main.cpp -o preview
./preview 27
```

Open `hill.ppm` in a PPM viewer such as Preview on macOS or GIMP. Expect an 800 × 500 image of an observatory at dusk, with a green dome, amber windows, a telescope and a tiled floor. The optional angle sets the orbit in degrees. Try `./preview -45`. Save a copy before changing the view. Each run of the same mode overwrites its previous image.

## Build your renderer

1. Read the declarations in `types.hpp`. The frame stores one RGB triple and one reciprocal depth per pixel. Its dimensions are always positive.
2. Edit `raster.hpp`. Each numbered function matches one lesson. Replace the line that throws an exception with your implementation. Keep the names and parameter types. Write the workbook’s independent stdin exercises in `solution.cpp`.
3. Compile and run the checks after each edit. Run one by number, or omit the number for all 30. The original starter deliberately reports missing implementations. Read `checks.cpp` to see the exact inputs and expectations.

```sh
c++ -std=c++17 checks.cpp -o checks
./checks 1
./checks
```

4. Once the checks pass, build the scene with your implementation. Omit `-DREFERENCE` to select your own header.

```sh
c++ -std=c++17 -O2 main.cpp -o hill
./hill 27
```

5. Compare your picture with the preview. For a closer look at one stage, open the corresponding function in `complete.hpp`. The scene and tests always include just one implementation header.

## A first image after lesson 4

Create a separate `outline.cpp` file with the following program. It uses your own frame functions. The result should contain a gold triangle on dark blue.

```cpp
#include <fstream>
#include "raster.hpp"

int main() {
    Frame f(96,64);
    RGB ink{255,187,76};
    line(f,4,55,48,7,ink);
    line(f,48,7,91,55,ink);
    line(f,91,55,4,55,ink);
    std::ofstream out("outline.ppm");
    ppm(out,f);
}
```

Run `c++ -std=c++17 outline.cpp -o outline`, then `./outline`. Inspect `outline.ppm`. Give the first endpoint a negative x and verify that the left edge is clipped cleanly.

## Try the later stages before the scene is complete

Use `c++ -std=c++17 checks.cpp -o checks` to test your own functions as you write them. Each numbered check below calls a helper directly. You can run it while `render` is still unfinished.

| Command | Prediction |
| --- | --- |
| `./checks 25` | At the projected floor seam 30 pixels below the horizon, the corrected v coordinate is 2. |
| `./checks 26` | At v = 0, moving u from 0.999 to 1.000 to 1.001 gives factors 1, 0.5 and 0.5. |
| `./checks 27` | At depth 13 the channel halfway from 1 to 2 rounds up to 2. |
| `./checks 29` | A single sample (255,2,3) at the bottom right of a black 4 × 2 frame resolves to (64,1,1) in the right output pixel. |

For a picture before lesson 30, use the reference preview. Rebuild it after editing `scene.hpp`. Changes to your own `raster.hpp` affect the checks above and the final student build.

```sh
c++ -std=c++17 -O2 -DREFERENCE main.cpp -o preview
./preview 27 --direct
./preview 27
```

Compare `direct.ppm` with `hill.ppm` at the same zoom. The direct view uses 800 × 500 centers and focal length 725. It writes the pixels immediately. The second view doubles both dimensions and focal length, then averages each block of four samples. Both files show the same field of view. Look for intermediate edge colors along the rim of the dome. After lesson 30, run the same two commands with `./hill` in place of `./preview` to compare your implementation.

## From world space to a sample

* Lessons 1–5 cover pixel addresses, output and vector differences. Lesson 4’s line helper is useful for diagnoses. The final filled scene needs no line pass.
* Lessons 6–10 place the eye and build camera axes. Y is up and positive camera z is forward.
* Lessons 11–15 cut against camera z = 1 before projecting. Keep coordinates and UVs together during clipping and fan triangulation.
* Lessons 16–20 walk a bounding box on the screen. Use samples at x + 0.5, y + 0.5. At positive signed area the rising and rightward horizontal edges own ties. Order edges BC, CA, AB.
* Lessons 21–25 add visibility and lighting. Clear depth to zero and keep larger reciprocal depth. Compute face light in world coordinates with the direction (−3, 5, −4). At each visible sample divide the weighted UV times reciprocal depth by the interpolated reciprocal depth.
* Lessons 26–30 fetch the scene faces, sample the tiled material and blend haze toward (104, 144, 177) from depth 7 through 19. Render at double width and height and halve both dimensions with `resolve`. The driver already doubles the focal length.

## Make it yours

The original mesh lives in `scene.hpp`. A ring joins two horizontal circles with panels. A box uses a center and three perpendicular half-axes. A quad accepts four corners and an optional tile count. Try a wider base, add a tiny lookout tower by changing a copy of the ring helper to accept a center offset, or replace the checker with alternating bands.

This teaching renderer assumes the modest finite coordinates of the supplied scene, a nonvertical camera and opaque faces. It clips only the near plane in camera space. Screen bounds restrict the raster loop. Its 1/256-pixel snapping helps shared edges agree, and its simple color model treats channel numbers as linear intensities.

## Bonus project after lesson 30

Build a shadow map for Hilltop Observatory. The [shadow workshop](shadows/README.md) includes seven functions to implement, a reference solution and fourteen checks. Render a second depth image from the sun, reconstruct camera samples in world space and correct false shadows on sloped faces. The original mesh, lesson checks and driver stay unchanged.

From this directory, run the following commands to preview the target.

```sh
cd shadows
c++ -std=c++17 -O2 -DREFERENCE main.cpp -o preview
./preview soft
```

Compare `sun.ppm`, `visibility.ppm` and `shadow.ppm`. Run `./preview raw` to see what happens when every neighboring depth is compared with the center of a sloping face. Open the workshop README for the repair and a set of experiments.
