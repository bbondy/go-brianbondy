#pragma once
#include "types.hpp"

// 1. Return -1 outside the frame.
inline int indexOf(int x, int y, int w, int h) {
    throw std::logic_error("Implement indexOf");
}

// 2. Clamp to 0..255. Round half up.
inline int channel(double x) {
    throw std::logic_error("Implement channel");
}

// 3. Write P3 with one triple per line.
inline void ppm(std::ostream& out, const Frame& frame) {
    throw std::logic_error("Implement ppm");
}

// 4. Visit both integer endpoints. Clip individual pixels.
inline void line(Frame& f, int x0, int y0, int x1, int y1, RGB ink) {
    throw std::logic_error("Implement line");
}

// 5. Displacement from b to a.
inline Vec sub(Vec a, Vec b) {
    throw std::logic_error("Implement sub");
}

// 6. Sum the component products.
inline double dot(Vec a, Vec b) {
    throw std::logic_error("Implement dot");
}

// 7. Right-hand cross product in the order supplied.
inline Vec cross(Vec a, Vec b) {
    throw std::logic_error("Implement cross");
}

// 8. Leave a zero vector zero.
inline Vec unit(Vec v) {
    throw std::logic_error("Implement unit");
}

// 9. Scale, rotate around Y in radians, translate.
inline Vec model(Vec v, double scale, double angle, Vec shift) {
    throw std::logic_error("Implement model");
}

// 10. World +Y up. Use positive forward depth. Avoid vertical views.
inline Vec view(Vec p, Vec eye, Vec target) {
    throw std::logic_error("Implement view");
}

// 11. Project a clipped vertex. Keep its raw UV.
inline Screen project(Vertex a, double focal, int w, int h) {
    throw std::logic_error("Implement project");
}

// 12. Interpolate a crossing edge at z = nearZ. Include its UV.
inline Vertex cut(Vertex a, Vertex b, double nearZ) {
    throw std::logic_error("Implement cut");
}

// 13. Walk cyclically. Add strict crossings and each kept endpoint.
inline std::vector<Vertex> clip(Triangle tri, double nearZ) {
    throw std::logic_error("Implement clip");
}

// 14. Anchor each triangle at vertex zero of this convex polygon.
inline std::vector<Triangle> fan(const std::vector<Vertex>& poly) {
    throw std::logic_error("Implement fan");
}

// 15. Signed double area of (a, b, sample).
inline double edge(Screen a, Screen b, double x, double y) {
    throw std::logic_error("Implement edge");
}

// 16. Floor minima, ceil maxima, clamp to the frame.
inline Rect bounds(Screen a, Screen b, Screen c, int w, int h) {
    throw std::logic_error("Implement bounds");
}

// 17. Positive winding, y down. Include top and left boundaries.
inline bool accepts(Screen a, Screen b, double e) {
    throw std::logic_error("Implement accepts");
}

// 18. Edges in order BC, CA, AB. Nonzero area.
inline Weights weights(Weights edges, double area) {
    throw std::logic_error("Implement weights");
}

// 19. Advance edge values BC, CA, AB by one column.
inline void stepX(Weights& e, Screen a, Screen b, Screen c) {
    throw std::logic_error("Implement stepX");
}

// 20. Combine three oriented half-plane tests for positive area.
inline bool covered(Weights e, Screen a, Screen b, Screen c) {
    throw std::logic_error("Implement covered");
}

// 21. Interpolate inverse depth across the projected face.
inline double reciprocal(Weights w, Screen a, Screen b, Screen c) {
    throw std::logic_error("Implement reciprocal");
}

// 22. Keep the strictly larger inverse depth. First wins ties.
inline bool claim(Frame& f, int i, double q) {
    throw std::logic_error("Implement claim");
}

// 23. World face order points out. Use 25% ambient and 75% diffuse.
inline double light(Triangle world, Vec toSun) {
    throw std::logic_error("Implement light");
}

// 24. Scale every linear channel, then round and clamp.
inline RGB shade(RGB base, double intensity) {
    throw std::logic_error("Implement shade");
}

// 25. Perspective-correct both texture coordinates using sample q.
inline UV texture(Weights w, Screen a, Screen b, Screen c, double q) {
    throw std::logic_error("Implement texture");
}

// 26. Unit squares, even sum bright and odd sum half as bright.
inline double checker(UV uv) {
    throw std::logic_error("Implement checker");
}

// 27. Linear ramp from clear at 7 to solid haze at 19.
inline RGB fog(RGB c, RGB haze, double z) {
    throw std::logic_error("Implement fog");
}

// 28. Read vertices by zero-based index in the given order.
inline Triangle fetch(const Mesh& mesh, Face f) {
    throw std::logic_error("Implement fetch");
}

// 29. Average each 2 by 2 block into one output pixel. Even dimensions.
inline Frame resolve(const Frame& high) {
    throw std::logic_error("Implement resolve");
}

// 30. Transform, clip at z=1, project, test coverage and depth, shade and store.
inline void render(Frame& frame, const Mesh& mesh, Vec eye, Vec target, double focal) {
    throw std::logic_error("Implement render");
}
