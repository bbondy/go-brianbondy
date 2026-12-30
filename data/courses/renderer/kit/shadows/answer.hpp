#pragma once
#include "support.hpp"

namespace shadows {

// 1. Map a world point into the square orthographic view. Keep ordinary z.
inline LightPoint projectSun(Vec point, const Sun& sun, int size) {
    Vec eye = unit(sun.toward) * sun.distance;
    Vec p = view(point, eye, {0, 0, 0});
    double factor = size / sun.span;
    return {size * .5 + p.x * factor, size * .5 - p.y * factor, p.z};
}

// 2. Store the nearest linearly interpolated depth at an in-bounds texel.
inline void stamp(DepthMap& map, int x, int y, Weights w,
                  LightPoint a, LightPoint b, LightPoint c) {
    double z = w[0] * a.z + w[1] * b.z + w[2] * c.z;
    double& stored = map.depth[y * map.size + x];
    stored = std::min(stored, z);
}

// 3. Rasterize all faces from the sun, including ones hidden from the camera.
inline DepthMap buildMap(const Mesh& mesh, const Sun& sun, int size) {
    DepthMap map(size);
    for (Face face : mesh.faces) {
        auto tri = fetch(mesh, face);
        auto a = projectSun(tri[0].pos, sun, size);
        auto b = projectSun(tri[1].pos, sun, size);
        auto c = projectSun(tri[2].pos, sun, size);
        walk(xy(a), xy(b), xy(c), size, size, [&](int x, int y, Weights w) {
            stamp(map, x, y, w, a, b, c);
        });
    }
    return map;
}

// 4. Recover the world point at the pixel center using positive camera q.
inline Vec unproject(const Camera& cam, int x, int y, double q) {
    Vec forward = unit(sub(cam.target, cam.eye));
    Vec right = unit(cross({0, 1, 0}, forward));
    Vec up = cross(forward, right);
    double z = 1 / q;
    double dx = (x + .5 - cam.w * .5) * z / cam.focal;
    double dy = (cam.h * .5 - y - .5) * z / cam.focal;
    return cam.eye + right * dx + up * dy + forward * z;
}

// 5. Count lit taps. Bias is already in depth units. Outside the map is lit.
inline double visibility(const DepthMap& map, LightPoint p, int radius,
                         double bias, Slope slope = {}) {
    if (p.x < 0 || p.y < 0 || p.x >= map.size || p.y >= map.size) return 1;
    int cx = int(std::floor(p.x)), cy = int(std::floor(p.y));
    int lit = 0, taps = 0;
    for (int y = cy - radius; y <= cy + radius; ++y) {
        for (int x = cx - radius; x <= cx + radius; ++x) {
            int index = indexOf(x, y, map.size, map.size);
            double expected = p.z + slope.dx * (x + .5 - p.x)
                                  + slope.dy * (y + .5 - p.y);
            if (index < 0 || expected <= map.depth[index] + bias) ++lit;
            ++taps;
        }
    }
    return double(lit) / taps;
}

// 6. Keep the ambient term and attenuate only the direct light.
inline double illuminate(double unblocked, double visible) {
    constexpr double ambient = .25;
    return ambient + (unblocked - ambient) * visible;
}

// 7. Solve for the receiver plane's depth change per texel along x and y.
inline Slope receiverSlope(LightPoint a, LightPoint b, LightPoint c) {
    double x1 = b.x - a.x, y1 = b.y - a.y, z1 = b.z - a.z;
    double x2 = c.x - a.x, y2 = c.y - a.y, z2 = c.z - a.z;
    double det = x1 * y2 - x2 * y1;
    if (std::abs(det) < 1e-9) return {};
    return {(z1 * y2 - z2 * y1) / det, (x1 * z2 - x2 * z1) / det};
}

} // namespace shadows
