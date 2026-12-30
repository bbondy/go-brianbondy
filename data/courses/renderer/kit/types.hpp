#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <iostream>
#include <stdexcept>
#include <vector>

struct RGB { int r, g, b; };
struct Vec { double x, y, z; };
struct UV { double u, v; };
struct Vertex { Vec pos; UV uv; };
struct Screen { double x, y, q; UV uv; }; // q = 1 / camera depth
using Triangle = std::array<Vertex, 3>;
struct Face { int a, b, c; RGB color; bool tiled; };
struct Mesh { std::vector<Vertex> verts; std::vector<Face> faces; };
struct Rect { int x0, y0, x1, y1; }; // exclusive upper bounds
using Weights = std::array<double, 3>;

struct Frame {
    int w, h;
    std::vector<RGB> color;
    std::vector<double> depth;
    Frame(int w, int h, RGB clear = {18, 28, 57})
        : w(w), h(h), color(w*h, clear), depth(w*h, 0) {}
};

inline Vec operator+(Vec a, Vec b) {
    return {a.x+b.x, a.y+b.y, a.z+b.z};
}
inline Vec operator*(Vec a, double k) {
    return {a.x*k, a.y*k, a.z*k};
}
inline double mix(double a, double b, double t) {
    return a + (b-a)*t;
}
