#pragma once
#ifdef REFERENCE
#include "answer.hpp"
#else
#include "starter.hpp"
#endif

namespace shadows {

// A diagnostic view of the light's nearest surfaces. Empty texels stay black.
// Depth from distance - span/2 to distance + span/2 fades from white to dark.
inline Frame depthPicture(const DepthMap& map, const Sun& sun) {
    Frame image(map.size, map.size, {0, 0, 0});
    for (std::size_t i = 0; i < map.depth.size(); ++i) {
        double z = map.depth[i];
        if (!std::isfinite(z)) continue;
        double t = std::clamp(.5 + (sun.distance - z) / sun.span, 0.0, 1.0);
        int value = channel(32 + 223 * t);
        image.color[i] = {value, value, value};
    }
    return image;
}

// The camera pass uses the same clipping, depth, UV and fog rules as lesson 30.
// A diagnostic mask records the final visibility at every winning sample.
inline void cameraPass(Frame& frame, Frame& mask, const Camera& cam,
                       const Mesh& mesh, const Sun& sun,
                       const DepthMap& map, Filter filter) {
    double bias = filter.bias * sun.span / map.size;
    for (Face face : mesh.faces) {
        auto tri = fetch(mesh, face);
        double fullLight = light(tri, sun.toward);
        Slope slope;
        if (filter.enabled && filter.correctSlope) {
            slope = receiverSlope(projectSun(tri[0].pos, sun, map.size),
                                  projectSun(tri[1].pos, sun, map.size),
                                  projectSun(tri[2].pos, sun, map.size));
        }
        for (Vertex& v : tri) v.pos = view(v.pos, cam.eye, cam.target);
        for (const auto& part : fan(clip(tri, 1))) {
            auto screen = [&](Vertex v) {
                return project(v, cam.focal, cam.w, cam.h);
            };
            Screen a = screen(part[0]), b = screen(part[1]), c = screen(part[2]);
            walk(a, b, c, cam.w, cam.h, [&](int x, int y, Weights w) {
                int index = y * cam.w + x;
                double q = reciprocal(w, a, b, c);
                if (!claim(frame, index, q)) return;

                double visible = 1;
                if (filter.enabled) {
                    Vec point = unproject(cam, x, y, q);
                    LightPoint p = projectSun(point, sun, map.size);
                    visible = visibility(map, p, filter.radius, bias, slope);
                }
                int gray = channel(255 * visible);
                mask.color[index] = {gray, gray, gray};
                double tile = face.tiled ? checker(texture(w, a, b, c, q)) : 1;
                double intensity = illuminate(fullLight, visible);
                RGB color = shade(face.color, intensity * tile);
                frame.color[index] = fog(color, {104, 144, 177}, 1 / q);
            });
        }
    }
}

} // namespace shadows
