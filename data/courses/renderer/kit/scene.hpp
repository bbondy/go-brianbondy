#pragma once
#include "types.hpp"

// Four corners in outward winding order. UV units are tile widths.
inline void quad(Mesh& m, Vec a, Vec b, Vec c, Vec d, RGB color, int tiles=0) {
    int i = int(m.verts.size());
    double t = tiles;
    m.verts.insert(m.verts.end(), {{a,{0,0}}, {b,{t,0}}, {c,{t,t}}, {d,{0,t}}});
    m.faces.push_back({i,i+1,i+2,color,tiles>0});
    m.faces.push_back({i,i+2,i+3,color,tiles>0});
}

// A ring of wall panels, possibly sloping inward or closing to a point.
inline void ring(Mesh& m, double low, double high, double r, double s,
                 RGB color, int panels=16) {
    auto point = [&](int i, double y, double radius) {
        double a = 2*std::acos(-1.0)*(i%panels)/panels;
        return Vec{radius*std::cos(a),y,radius*std::sin(a)};
    };
    for (int i=0; i<panels; ++i)
        quad(m,point(i,low,r),point(i,high,s),point(i+1,high,s),point(i+1,low,r),color);
}

// x, y and z are perpendicular half-axes with cross(x,y) pointing along z.
inline void box(Mesh& m, Vec center, Vec x, Vec y, Vec z, RGB color) {
    for (int k=0; k<3; ++k) {
        for (int s : {-1,1}) {
            Vec p = center+z*s, u=x*s;
            quad(m,p+u*(-1)+y*(-1),p+u+y*(-1),p+u+y,p+u*(-1)+y,color);
        }
        Vec old = x;
        x=y;
        y=z;
        z=old;
    }
}

inline Mesh observatory() {
    Mesh m;
    RGB ochre{251,168,84}, copper{68,198,179}, wall{249,222,180}, dark{42,65,95};
    quad(m,{-6,0,-6},{-6,0,6},{6,0,6},{6,0,-6},{145,171,194},16);
    ring(m,0,.25,2.2,2,dark);
    ring(m,.25,.32,2,0,wall);
    ring(m,.25,1.85,1.45,1.45,wall);
    ring(m,1.82,1.99,1.57,1.57,ochre);
    ring(m,1.99,2.58,1.52,1.38,copper);
    ring(m,2.58,3.02,1.38,1.0,copper);
    ring(m,3.02,3.3,1,.55,copper);
    ring(m,3.3,3.39,.55,0,copper);
    for (int i=0; i<8; ++i) {
        double a = std::acos(-1.0)*i/4;
        Vec outward{std::sin(a),0,std::cos(a)}, side{std::cos(a),0,-std::sin(a)};
        box(m,outward*1.44+Vec{0,1.12,0},side*.24,{0,.38,0},outward*.05,dark);
        box(m,outward*1.50+Vec{0,1.12,0},side*.17,{0,.31,0},outward*.02,ochre);
    }
    Vec origin{0,2.3,0}, axis{.8,.6,0}, up{-.6,.8,0};
    box(m,origin+axis*1.7,axis*1.3,up*.26,{0,0,.26},dark);
    box(m,origin+axis*2.9,axis*.16,up*.34,{0,0,.34},ochre);
    box(m,origin+axis*3.06,axis*.02,up*.25,{0,0,.25},copper);
    return m;
}

inline void sky(Frame& f) {
    for (int y=0; y<f.h; ++y) {
        for (int x=0; x<f.w; ++x) {
            double t = double(y)/f.h;
            RGB c{int(14+123*t), int(23+151*t), int(58+128*t)};
            double u = (x-.18*f.w)/f.h, v = t-.2;
            if (u*u+v*v < .0049) c = {248,229,174};
            f.color[y*f.w+x] = c;
        }
    }
}
