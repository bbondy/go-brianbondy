#include <sstream>
#include <string>
#ifdef REFERENCE
#include "complete.hpp"
#else
#include "raster.hpp"
#endif

bool closeTo(double a, double b) { return std::abs(a-b) < 1e-8; }

int main(int argc, char** argv) {
    int requested = argc == 2 ? std::stoi(argv[1]) : 0;
    if (requested < 0 || requested > 30) return 2;
    int failures = 0;
    auto check = [&](int lesson, const char* name, auto test) {
        if (requested && requested != lesson) return;
        std::cout << lesson << " " << name;
        try {
            if (test()) {
                std::cout << " ok\n";
                return;
            }
            std::cout << " failed\n";
        } catch (std::exception& e) {
            std::cout << " - " << e.what() << '\n';
        }
        ++failures;
    };
    check(1, "indexOf", [] {
        return indexOf(2,1,4,2) == 6 && indexOf(4,0,4,2) == -1;
    });
    check(2, "channel", [] {
        return channel(255.6)==255 && channel(-1)==0 && channel(2.5)==3;
    });
    check(3, "ppm", [] {
        std::ostringstream out;
        ppm(out, Frame(1,1,{2,3,4}));
        return out.str()=="P3\n1 1\n255\n2 3 4\n";
    });
    check(4, "line", [] {
        Frame f(4,3,{0,0,0});
        line(f,-1,0,3,2,{9,8,7});
        Frame tall(12,23,{0,0,0});
        line(tall,0,0,11,22,{9,8,7});
        return f.color[4].r == 9 && f.color[11].r == 9 && !f.color[0].r
            && tall.color[15*12+8].r == 9 && !tall.color[15*12+7].r;
    });
    check(5, "sub", [] {
        Vec d = sub({3,2,1},{4,2,-5});
        return d.x == -1 && d.y == 0 && d.z == 6;
    });
    check(6, "dot", [] {
        return dot({2,-1,3},{3,4,-2}) == -4;
    });
    check(7, "cross", [] {
        Vec p = cross({0,1,1},{1,0,0});
        return p.x == 0 && p.y == 1 && p.z == -1;
    });
    check(8, "unit", [] {
        return closeTo(unit({3,0,4}).x, .6) && unit({0,0,0}).z == 0;
    });
    check(9, "model", [] {
        Vec p = model({2,0,1},3,std::acos(-1.0)/2,{1,2,3});
        return closeTo(p.x,4) && closeTo(p.y,2) && closeTo(p.z,-3);
    });
    check(10, "view", [] {
        Vec p = view({2,4,-3},{1,2,0},{4,2,0});
        return closeTo(p.x,3) && closeTo(p.y,2) && closeTo(p.z,1);
    });
    check(11, "project", [] {
        auto p = project({{2,1,4},{3,7}},8,10,10);
        return p.x==9 && p.y==3 && p.q==.25 && p.uv.u==3;
    });
    check(12, "cut", [] {
        auto p = cut({{2,0,1},{1,0}}, {{8,6,4},{4,6}},2);
        return closeTo(p.pos.x,4) && closeTo(p.uv.v,2) && p.pos.z==2;
    });
    check(13, "clip", [] {
        Triangle tri{};
        tri[0].pos.z = 0;
        tri[1].pos.z = tri[2].pos.z = 2;
        return clip(tri,1).size()==4 && clip(tri,2).size()==2;
    });
    check(14, "fan", [] {
        std::vector<Vertex> p(4);
        p[3].pos.x = 7;
        auto t = fan(p);
        return t.size()==2 && t[1][2].pos.x==7 && fan({}).empty();
    });
    check(15, "edge", [] {
        return edge({1,2,0,{}},{4,3,0,{}},2,4)==5;
    });
    check(16, "bounds", [] {
        Rect r = bounds({-.1,2.1,0,{}},{1,1.5,0,{}},{2.1,5,0,{}},4,4);
        return r.x0==0 && r.y0==1 && r.x1==3 && r.y1==4;
    });
    check(17, "accepts", [] {
        Screen a{1,1,0,{}}, b{3,1,0,{}};
        return accepts(a,b,0) && !accepts(b,a,0) && accepts(b,a,.1);
    });
    check(18, "weights", [] {
        auto w = weights({3,1,4},8);
        return w[0]==.375 && w[1]==.125 && w[2]==.5;
    });
    check(19, "stepX", [] {
        Weights e{3,3,3};
        stepX(e, {1,1,0,{}}, {4,1,0,{}}, {1,4,0,{}});
        return e == Weights{0,6,3};
    });
    check(20, "covered", [] {
        Screen a{0,0,0,{}}, b{2,0,0,{}}, c{0,2,0,{}};
        return covered({4,0,0},a,b,c) && !covered({0,2,2},a,b,c);
    });
    check(21, "reciprocal", [] {
        return reciprocal({.25,.25,.5},{0,0,1,{}},{0,0,.5,{}},{0,0,.25,{}})==.5;
    });
    check(22, "claim", [] {
        Frame f(1,1);
        return claim(f,0,.5) && !claim(f,0,.5) && !claim(f,0,.25) && claim(f,0,1);
    });
    check(23, "light", [] {
        Triangle t{};
        t[1].pos.x = 1;
        t[2].pos.y = 2;
        return light(t,{0,0,2})==1 && light(t,{0,0,-2})==.25;
    });
    check(24, "shade", [] {
        auto c = shade({255,3,0},.5);
        return c.r==128 && c.g==2 && c.b==0;
    });
    check(25, "texture", [] {
        Screen a{0,0,1,{0,1}}, b{2,0,.5,{3,4}};
        auto p = texture({.5,.5,0},a,b,b,.75);
        // On the receding floor, seam 2 lies 30 pixels below the horizon.
        Screen nearEnd{0, 60, .5, {0, 0}}, farEnd{0, 20, 1.0/6, {0, 4}};
        Screen third{10, 20, 1.0/6, {1, 4}};
        auto seam = texture({.25, .75, 0}, nearEnd, farEnd, third, .25);
        return closeTo(p.u,1) && closeTo(p.v,2) && closeTo(seam.v,2);
    });
    check(26, "checker", [] {
        return checker({-.25,0})==.5 && checker({1.5,-1})==1
            && checker({.999,0})==1 && checker({1,0})==.5 && checker({1.001,0})==.5;
    });
    check(27, "fog", [] {
        RGB a{1,4,0}, b{2,6,10};
        auto c = fog(a,b,13);
        return c.r==2 && c.g==5 && c.b==5 && fog(a,b,20).b==10
            && fog({54,0,0},{0,0,0},14).r==23;
    });
    check(28, "fetch", [] {
        Mesh m;
        m.verts.resize(4);
        m.verts[2].uv.u=42;
        return fetch(m,{1,2,0,{},false})[1].uv.u==42;
    });
    check(29, "resolve", [] {
        Frame f(4,2,{0,0,0});
        f.color[7]={255,2,3};
        auto r = resolve(f);
        return r.w==2 && r.h==1 && !r.color[0].r && r.color[1].r==64
            && r.color[1].g==1 && r.color[1].b==1;
    });
    check(30, "render", [] {
        Mesh m;
        m.verts = {{{-1,1,2},{}},{{1,1,2},{}},{{-1,-1,2},{}}};
        m.faces = {{0,1,2,{255,0,0},false}};
        Frame f(4,4);
        render(f,m,{0,0,0},{0,0,1},4);
        return closeTo(f.depth[0],.5) && f.depth[3]==0 && f.color[0].r>0 && !f.color[0].g;
    });
    return failures != 0;
}
