#pragma once
#include "support.hpp"

namespace shadows {

// Replace each unfinished(...) call with your implementation.
// Passing the inputs through the helper keeps the starter warning-free.
template<class... Inputs>
[[noreturn]] void unfinished(const char* step, const Inputs&...) {
    throw std::logic_error(step);
}

// 1. Map a world point into the square orthographic view. Keep ordinary z.
inline LightPoint projectSun(Vec point, const Sun& sun, int size) {
    unfinished("Implement step 1", point, sun, size);
}

// 2. Store the nearest linearly interpolated depth at an in-bounds texel.
inline void stamp(DepthMap& map, int x, int y, Weights w,
                  LightPoint a, LightPoint b, LightPoint c) {
    unfinished("Implement step 2", map, x, y, w, a, b, c);
}

// 3. Rasterize all faces from the sun, including ones hidden from the camera.
inline DepthMap buildMap(const Mesh& mesh, const Sun& sun, int size) {
    unfinished("Implement step 3", mesh, sun, size);
}

// 4. Recover the world point at the pixel center using positive camera q.
inline Vec unproject(const Camera& cam, int x, int y, double q) {
    unfinished("Implement step 4", cam, x, y, q);
}

// 5. Count lit taps. Bias is already in depth units. Outside the map is lit.
inline double visibility(const DepthMap& map, LightPoint p, int radius,
                         double bias, Slope slope = {}) {
    unfinished("Implement step 5", map, p, radius, bias, slope);
}

// 6. Keep the ambient term and attenuate only the direct light.
inline double illuminate(double unblocked, double visible) {
    unfinished("Implement step 6", unblocked, visible);
}

// 7. Solve for the receiver plane's depth change per texel along x and y.
inline Slope receiverSlope(LightPoint a, LightPoint b, LightPoint c) {
    unfinished("Implement step 7", a, b, c);
}

} // namespace shadows
