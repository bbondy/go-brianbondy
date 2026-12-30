#include <string>
#include "pass.hpp"

using namespace shadows;

bool closeTo(double a, double b) {
    return std::abs(a - b) < 1e-8;
}

void expect(bool ok, const char* message) {
    if (!ok) throw std::runtime_error(message);
}

int main(int argc, char** argv) {
    std::string selected = argc > 1 ? argv[1] : "all";
    int ran = 0, failed = 0;
    auto check = [&](int step, const char* title, auto test) {
        if (selected != "all" && selected != std::to_string(step)) return;
        ++ran;
        std::cout << step << " " << title;
        try {
            test();
            std::cout << " ok\n";
        } catch (const std::exception& e) {
            ++failed;
            std::cout << " - " << e.what() << '\n';
        }
    };

    const Sun front{{0, 0, -1}, 8, 10};
    check(1, "orthographic scale", [&] {
        auto a = projectSun({-2, 1, -3}, front, 16);
        auto b = projectSun({-2, 1, 3}, front, 16);
        expect(closeTo(a.x, 4) && closeTo(a.y, 6), "Check scale and y direction");
        expect(closeTo(a.x, b.x) && closeTo(a.y, b.y), "Distance changed the footprint");
        expect(closeTo(a.z, 7) && closeTo(b.z, 13), "Use linear depth from the light");
    });
    check(1, "rotation and normalization", [] {
        Sun side{{-6, 0, 0}, 6, 12};
        auto p = projectSun({-3, 2, 1}, side, 12);
        expect(closeTo(p.x, 4) && closeTo(p.y, 2) && closeTo(p.z, 9),
               "A side view looks along +x with right along -z");
    });
    check(2, "depth interpolation and storage", [] {
        DepthMap map(4);
        LightPoint a{0, 0, 2}, b{4, 0, 6}, c{0, 4, 10};
        stamp(map, 2, 1, {.25, .25, .5}, a, b, c);
        expect(closeTo(map.depth[6], 7), "Weighted depth should be 7 at index 6");
        stamp(map, 2, 1, {0, 0, 1}, a, b, c);
        expect(closeTo(map.depth[6], 7), "A farther depth replaced a nearer one");
        stamp(map, 2, 1, {1, 0, 0}, a, b, c);
        expect(closeTo(map.depth[6], 2) && std::isinf(map.depth[9]),
               "Check nearest write and neighboring cells");
    });
    check(3, "overlapping plates", [&] {
        Mesh mesh;
        for (int z : {2, -2}) {
            double d = z;
            quad(mesh, {-2, 2, d}, {2, 2, d}, {2, -2, d}, {-2, -2, d}, {});
        }
        auto map = buildMap(mesh, front, 8);
        int filled = 0;
        for (double depth : map.depth) {
            if (std::isfinite(depth)) {
                ++filled;
                expect(closeTo(depth, 8), "The nearer plate should win every overlap");
            }
        }
        expect(filled == 16, "Expected a solid 4 by 4 footprint");
        std::reverse(mesh.faces.begin(), mesh.faces.end());
        expect(buildMap(mesh, front, 8).depth == map.depth, "Check submission order");
    });
    check(3, "winding on a ramp", [&] {
        Mesh mesh;
        mesh.verts = {{{-4, 4, 0}, {}}, {{-4, -4, 4}, {}}, {{4, 4, 0}, {}}};
        mesh.faces = {{0, 1, 2, {}, false}};
        auto map = buildMap(mesh, front, 8);
        expect(closeTo(map.depth[16], 11.25), "Row 2 samples y=2.5 on the ramp");
        expect(std::isinf(map.depth[63]), "A sample outside the triangle was painted");
    });
    check(4, "unproject a half-pixel center", [] {
        Camera cam{{0, 0, -5}, {0, 0, 0}, 4, 5, 3};
        Vec p = unproject(cam, 3, 0, .25);
        expect(closeTo(p.x, 1) && closeTo(p.y, 1) && closeTo(p.z, -1),
               "Recover the point one unit right and one unit up");
    });
    check(4, "round trip with a tilted camera", [] {
        Camera cam{{4, 3, -2}, {0, 1, 0}, 85, 93, 65};
        Vec world = unproject(cam, 18, 47, .125);
        Vertex v{view(world, cam.eye, cam.target), {}};
        auto p = project(v, cam.focal, cam.w, cam.h);
        expect(closeTo(p.x, 18.5) && closeTo(p.y, 47.5) && closeTo(p.q, .125),
               "Check all three camera basis vectors");
    });
    check(5, "ties and bias", [] {
        DepthMap map(2);
        map.depth[1] = 5;
        expect(visibility(map, {1.3, .9, 5}, 0, 0) == 1, "Equal depth must pass");
        expect(visibility(map, {1.3, .9, 5.1}, 0, .05) == 0, "Occluder was missed");
        expect(visibility(map, {1.3, .9, 5.1}, 0, .2) == 1, "Check the bias sign");
        expect(visibility(map, {1.3, 1.4, 20}, 0, 0) == 1, "Empty cells are lit");
    });
    check(5, "filter and map boundary", [] {
        DepthMap map(3);
        map.depth.assign(9, 4);
        map.depth[3] = 10;
        expect(closeTo(visibility(map, {1.5, 1.5, 7}, 1, 0), 1.0/9),
               "Compare per tap before averaging");
        expect(closeTo(visibility(map, {2.5, 2.5, 7}, 1, 0), 5.0/9),
               "The five taps beyond the corner are lit");
        expect(visibility(map, {-.01, 1.5, 7}, 1, 0) == 1,
               "Check bounds before converting to integers");
    });
    check(6, "preserve ambient", [] {
        expect(closeTo(illuminate(.85, 0), .25), "Shadow still receives ambient");
        expect(closeTo(illuminate(.85, .5), .55), "Only half of direct light survives");
        expect(closeTo(illuminate(.85, 1), .85), "Full light should be unchanged");
    });
    check(7, "receiver-plane gradients", [] {
        LightPoint a{1, 1, 3}, b{3, 5, 5}, c{5, 1, 5};
        Slope s = receiverSlope(a, b, c);
        expect(closeTo(s.dx, .5) && closeTo(s.dy, .25), "Solve both linear equations");
        s = receiverSlope(a, a, c);
        expect(s.dx == 0 && s.dy == 0, "Degenerate projections need a safe fallback");
    });
    check(7, "sloped self-shadow", [] {
        DepthMap map(3);
        map.depth = {7.25, 7.75, 8.25, 7.5, 8, 8.5, 7.75, 8.25, 8.75};
        LightPoint p{1.5, 1.5, 8};
        expect(closeTo(visibility(map, p, 1, 0), 5.0/9), "Check the uncorrected trace");
        expect(closeTo(visibility(map, p, 1, 0, {.5, .25}), 1), "The plane shadows itself");
        map.depth[4] = 2;
        expect(closeTo(visibility(map, p, 1, 0, {.5, .25}), 8.0/9),
               "A real blocker should survive correction");
    });
    check(8, "observatory shadow and clear floor", [] {
        Sun sun;
        auto map = buildMap(observatory(), sun, 256);
        auto sample = [&](Vec p) {
            return visibility(map, projectSun(p, sun, 256), 0, .1);
        };
        expect(sample({1.8, 0, 2.4}) == 0, "A ray through the dome should be blocked");
        expect(sample({-2.8, 0, -3.2}) == 1, "The sunward floor should be clear");
    });
    check(8, "camera output and depth invariance", [] {
        auto mesh = observatory();
        Sun sun;
        auto map = buildMap(mesh, sun, 128);
        Camera cam{{6, 4.4, -6.7}, {0, 1.75, 0}, 232, 256, 160};
        Frame base(cam.w, cam.h), off = base, on = base, mask = base;
        render(base, mesh, cam.eye, cam.target, cam.focal);
        cameraPass(off, mask, cam, mesh, sun, map, {0, .1, false});
        cameraPass(on, mask, cam, mesh, sun, map, {});
        int darkened = 0;
        for (std::size_t i = 0; i < base.color.size(); ++i) {
            auto a = base.color[i], b = off.color[i], c = on.color[i];
            expect(closeTo(base.depth[i], off.depth[i]) && off.depth[i] == on.depth[i],
                   "Shadows changed camera visibility");
            // A winding swap may alter the last rounding bit in an interpolation.
            expect(std::abs(a.r-b.r) <= 1 && std::abs(a.g-b.g) <= 1 && std::abs(a.b-b.b) <= 1,
                   "Unshadowed shading diverged from lesson 30");
            expect(c.r <= b.r && c.g <= b.g && c.b <= b.b, "Shadow brightened a pixel");
            if (c.r < b.r) ++darkened;
        }
        expect(darkened > 100, "Expected a visible cast shadow");
    });

    if (!ran) {
        std::cerr << "Choose all or a step from 1 to 8\n";
        return 2;
    }
    std::cout << ran - failed << "/" << ran << " passed\n";
    return failed == 0 ? 0 : 1;
}
