#pragma once
#include "types.hpp"

// 1. Return -1 outside the frame.
inline int indexOf(int x, int y, int w, int h) {
    if (x < 0 || y < 0 || x >= w || y >= h) return -1;
    return y*w + x;
}

// 2. Clamp to 0..255. Round half up.
inline int channel(double x) {
    return int(std::clamp(x, 0.0, 255.0) + 0.5);
}

// 3. Write P3 with one triple per line.
inline void ppm(std::ostream& out, const Frame& frame) {
    out << "P3\n" << frame.w << ' ' << frame.h << "\n255\n";
    for (auto c : frame.color)
        out << c.r << ' ' << c.g << ' ' << c.b << '\n';
}

// 4. Visit both integer endpoints. Clip individual pixels.
inline void line(Frame& f, int x0, int y0, int x1, int y1, RGB ink) {
    int n = std::max(std::abs(x1-x0), std::abs(y1-y0));
    // Divide only after weighting the endpoints. Rounding i/n first can
    // put an exact halfway point just below its intended position.
    auto coordinate = [n](int a, int b, int i) {
        if (n == 0) return a;
        double numerator = double(n-i)*a + double(i)*b;
        return int(std::floor(numerator/n + 0.5));
    };
    for (int i = 0; i <= n; ++i) {
        int x = coordinate(x0, x1, i);
        int y = coordinate(y0, y1, i);
        int j = indexOf(x,y,f.w,f.h);
        if (j >= 0) f.color[j] = ink;
    }
}

// 5. Displacement from b to a.
inline Vec sub(Vec a, Vec b) {
    return {a.x-b.x, a.y-b.y, a.z-b.z};
}

// 6. Sum the component products.
inline double dot(Vec a, Vec b) {
    return a.x*b.x + a.y*b.y + a.z*b.z;
}

// 7. Right-hand cross product in the order supplied.
inline Vec cross(Vec a, Vec b) {
    return {a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x};
}

// 8. Leave a zero vector zero.
inline Vec unit(Vec v) {
    double length = std::sqrt(dot(v,v));
    return length == 0 ? Vec{0,0,0} : v*(1/length);
}

// 9. Scale, rotate around Y in radians, translate.
inline Vec model(Vec v, double scale, double angle, Vec shift) {
    v = v * scale;
    double c = std::cos(angle), s = std::sin(angle);
    return Vec{c*v.x+s*v.z, v.y, -s*v.x+c*v.z} + shift;
}

// 10. World +Y up. Use positive forward depth. Avoid vertical views.
inline Vec view(Vec p, Vec eye, Vec target) {
    Vec forward = unit(sub(target,eye));
    Vec right = unit(cross({0,1,0},forward));
    Vec up = cross(forward,right);
    Vec d = sub(p,eye);
    return {dot(d,right), dot(d,up), dot(d,forward)};
}

// 11. Project a clipped vertex. Keep its raw UV.
inline Screen project(Vertex a, double focal, int w, int h) {
    double q = 1/a.pos.z;
    return {w*0.5 + focal*a.pos.x*q, h*0.5 - focal*a.pos.y*q, q, a.uv};
}

// 12. Interpolate a crossing edge at z = nearZ. Include its UV.
inline Vertex cut(Vertex a, Vertex b, double nearZ) {
    double t = (nearZ-a.pos.z)/(b.pos.z-a.pos.z);
    return {{mix(a.pos.x,b.pos.x,t), mix(a.pos.y,b.pos.y,t), nearZ},
            {mix(a.uv.u,b.uv.u,t), mix(a.uv.v,b.uv.v,t)}};
}

// 13. Walk cyclically. Add strict crossings and each kept endpoint.
inline std::vector<Vertex> clip(Triangle tri, double nearZ) {
    std::vector<Vertex> poly;
    Vertex prev = tri.back();
    for (auto cur : tri) {
        double a = prev.pos.z - nearZ, b = cur.pos.z - nearZ;
        if ((a < 0 && b > 0) || (a > 0 && b < 0))
            poly.push_back(cut(prev,cur,nearZ));
        if (b >= 0) poly.push_back(cur);
        prev = cur;
    }
    return poly;
}

// 14. Anchor each triangle at vertex zero of this convex polygon.
inline std::vector<Triangle> fan(const std::vector<Vertex>& poly) {
    std::vector<Triangle> result;
    for (std::size_t i=1; i+1<poly.size(); ++i)
        result.push_back({poly[0],poly[i],poly[i+1]});
    return result;
}

// 15. Signed double area of (a, b, sample).
inline double edge(Screen a, Screen b, double x, double y) {
    return (b.x-a.x)*(y-a.y) - (b.y-a.y)*(x-a.x);
}

// 16. Floor minima, ceil maxima, clamp to the frame.
inline Rect bounds(Screen a, Screen b, Screen c, int w, int h) {
    auto limit = [](double x, int size) {
        return int(std::clamp(x,0.0,double(size)));
    };
    return {limit(std::floor(std::min({a.x,b.x,c.x})), w),
            limit(std::floor(std::min({a.y,b.y,c.y})), h),
            limit(std::ceil (std::max({a.x,b.x,c.x})), w),
            limit(std::ceil (std::max({a.y,b.y,c.y})), h)};
}

// 17. Positive winding, y down. Include top and left boundaries.
inline bool accepts(Screen a, Screen b, double e) {
    bool inclusive = b.y < a.y || (b.y == a.y && b.x > a.x);
    return e > 0 || (e == 0 && inclusive);
}

// 18. Edges in order BC, CA, AB. Nonzero area.
inline Weights weights(Weights edges, double area) {
    return {edges[0]/area, edges[1]/area, edges[2]/area};
}

// 19. Advance edge values BC, CA, AB by one column.
inline void stepX(Weights& e, Screen a, Screen b, Screen c) {
    e[0] += b.y-c.y;
    e[1] += c.y-a.y;
    e[2] += a.y-b.y;
}

// 20. Combine three oriented half-plane tests for positive area.
inline bool covered(Weights e, Screen a, Screen b, Screen c) {
    return accepts(b,c,e[0]) && accepts(c,a,e[1]) && accepts(a,b,e[2]);
}

// 21. Interpolate inverse depth across the projected face.
inline double reciprocal(Weights w, Screen a, Screen b, Screen c) {
    return w[0]*a.q + w[1]*b.q + w[2]*c.q;
}

// 22. Keep the strictly larger inverse depth. First wins ties.
inline bool claim(Frame& f, int i, double q) {
    if (q <= f.depth[i]) return false;
    f.depth[i] = q;
    return true;
}

// 23. World face order points out. Use 25% ambient and 75% diffuse.
inline double light(Triangle world, Vec toSun) {
    Vec a = world[0].pos;
    Vec n = unit(cross(sub(world[1].pos,a),sub(world[2].pos,a)));
    return .25 + .75 * std::max(0.0, dot(n,unit(toSun)));
}

// 24. Scale every linear channel, then round and clamp.
inline RGB shade(RGB base, double intensity) {
    return {channel(base.r*intensity), channel(base.g*intensity),
            channel(base.b*intensity)};
}

// 25. Perspective-correct both texture coordinates using sample q.
inline UV texture(Weights w, Screen a, Screen b, Screen c, double q) {
    double f = w[0]*a.q/q, g = w[1]*b.q/q, h = w[2]*c.q/q;
    return {f*a.uv.u + g*b.uv.u + h*c.uv.u,
            f*a.uv.v + g*b.uv.v + h*c.uv.v};
}

// 26. Unit squares, even sum bright and odd sum half as bright.
inline double checker(UV uv) {
    int tile = int(std::floor(uv.u)) + int(std::floor(uv.v));
    return tile % 2 == 0 ? 1 : .5;
}

// 27. Linear ramp from clear at 7 to solid haze at 19.
inline RGB fog(RGB c, RGB haze, double z) {
    double k = std::clamp(z-7, 0.0, 12.0);
    auto blend = [k](int a, int b) {
        return channel(((12-k)*a + k*b)/12);
    };
    return {blend(c.r,haze.r), blend(c.g,haze.g), blend(c.b,haze.b)};
}

// 28. Read vertices by zero-based index in the given order.
inline Triangle fetch(const Mesh& mesh, Face f) {
    return {mesh.verts.at(f.a), mesh.verts.at(f.b), mesh.verts.at(f.c)};
}

// 29. Average each 2 by 2 block into one output pixel. Even dimensions.
inline Frame resolve(const Frame& high) {
    Frame low(high.w/2, high.h/2);
    for (int y=0; y<low.h; ++y) {
        for (int x=0; x<low.w; ++x) {
            int i = indexOf(2*x,2*y,high.w,high.h);
            RGB sum{};
            for (int j : {i,i+1,i+high.w,i+high.w+1}) {
                sum.r += high.color[j].r;
                sum.g += high.color[j].g;
                sum.b += high.color[j].b;
            }
            low.color[y*low.w+x] = {channel(sum.r*.25), channel(sum.g*.25),
                                     channel(sum.b*.25)};
        }
    }
    return low;
}

// 30. Transform, clip at z=1, project, test coverage and depth, shade and store.
inline void render(Frame& frame, const Mesh& mesh, Vec eye, Vec target, double focal) {
    for (Face face : mesh.faces) {
        auto tri = fetch(mesh,face);
        double intensity = light(tri,{-3,5,-4});
        for (Vertex& v : tri) v.pos = view(v.pos,eye,target);
        for (auto part : fan(clip(tri,1))) {
            auto screen = [&](Vertex v) { return project(v,focal,frame.w,frame.h); };
            Screen a = screen(part[0]), b = screen(part[1]), c = screen(part[2]);
            // Snap to a 1/256 grid so the incremental edge walk is reproducible.
            for (Screen* p : {&a,&b,&c}) {
                p->x = std::round(p->x*256)/256;
                p->y = std::round(p->y*256)/256;
            }
            double area = edge(a,b,c.x,c.y);
            if (area == 0) continue;
            if (area < 0) {
                std::swap(b,c);
                area = -area;
            }
            Rect r = bounds(a,b,c,frame.w,frame.h);
            for (int y=r.y0; y<r.y1; ++y) {
                double px = r.x0+.5, py = y+.5;
                Weights e{edge(b,c,px,py),edge(c,a,px,py),edge(a,b,px,py)};
                for (int x=r.x0; x<r.x1; ++x, stepX(e,a,b,c)) {
                    if (!covered(e,a,b,c)) continue;
                    auto w = weights(e,area);
                    double q = reciprocal(w,a,b,c);
                    int i = indexOf(x,y,frame.w,frame.h);
                    if (!claim(frame,i,q)) continue;
                    double k = face.tiled ? checker(texture(w,a,b,c,q)) : 1;
                    RGB color = shade(face.color,intensity*k);
                    frame.color[i] = fog(color,{104,144,177},1/q);
                }
            }
        }
    }
}
