#pragma once
#include <limits>
#ifdef USE_MY_RENDERER
#include "../raster.hpp"
#else
#include "../complete.hpp"
#endif
#include "../scene.hpp"

namespace shadows {

struct Sun {
    Vec toward = {-3, 5, -4};
    double span = 18;      // World units across the square map.
    double distance = 16;  // Place the light's reference plane behind the whole mesh.
};

struct LightPoint {
    double x, y, z;  // Continuous texel coordinates and linear depth from the sun.
};

struct DepthMap {
    int size;
    std::vector<double> depth;

    explicit DepthMap(int n)
        : size(n), depth(n*n, std::numeric_limits<double>::infinity()) {}
};

struct Camera {
    Vec eye, target;
    double focal;
    int w, h;
};

struct Slope { double dx = 0, dy = 0; };

struct Filter {
    int radius = 1;       // 0 for one tap, 1 for a 3 by 3 neighborhood.
    double bias = 0.1;    // Multiples of one texel's width in world units.
    bool enabled = true;
    bool correctSlope = true;
};

// Use lesson 30's coverage rules for both projections. The callback gets
// barycentric weights in the ORIGINAL corner order even after a winding swap.
template<class Visit>
void walk(Screen a, Screen b, Screen c, int width, int height, Visit visit) {
    for (Screen* p : {&a, &b, &c}) {
        p->x = std::round(p->x * 256) / 256;
        p->y = std::round(p->y * 256) / 256;
    }
    double area = edge(a, b, c.x, c.y);
    if (area == 0) return;
    bool flipped = area < 0;
    if (flipped) {
        std::swap(b, c);
        area = -area;
    }
    Rect r = bounds(a, b, c, width, height);
    for (int y = r.y0; y < r.y1; ++y) {
        double x0 = r.x0 + .5, py = y + .5;
        Weights e{edge(b, c, x0, py), edge(c, a, x0, py), edge(a, b, x0, py)};
        for (int x = r.x0; x < r.x1; ++x, stepX(e, a, b, c)) {
            if (!covered(e, a, b, c)) continue;
            Weights w = weights(e, area);
            if (flipped) std::swap(w[1], w[2]);
            visit(x, y, w);
        }
    }
}

// Only x and y enter the edge tests. Keep the light's z separate from camera q.
inline Screen xy(LightPoint p) {
    return {p.x, p.y, 0, {}};
}

} // namespace shadows
