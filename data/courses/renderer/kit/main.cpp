#include <fstream>
#include <string>
#ifdef REFERENCE
#include "complete.hpp"
#else
#include "raster.hpp"
#endif
#include "scene.hpp"

int main(int argc, char** argv) {
    try {
        if (argc > 3 || (argc == 3 && std::string(argv[2]) != "--direct"))
            throw std::invalid_argument("Usage: hill [degrees [--direct]]");
        bool direct = argc == 3;
        double degrees = argc > 1 ? std::stod(argv[1]) : 27;
        if (!std::isfinite(degrees) || std::abs(degrees)>3600)
            throw std::invalid_argument("Choose an angle from -3600 to 3600");
        double angle = degrees * std::acos(-1.0)/180;
        Vec eye = model({0,4.4,-9},1,angle,{0,0,0});
        // Scale the focal length with the sampling grid to preserve framing.
        int scale = direct ? 1 : 2;
        Frame frame(800 * scale, 500 * scale);
        sky(frame);
        render(frame, observatory(), eye, {0, 1.75, 0}, 725 * scale);
        std::string name = direct ? "direct.ppm" : "hill.ppm";
        std::ofstream out(name);
        if (direct) {
            ppm(out, frame);
        } else {
            ppm(out, resolve(frame));
        }
        out.close();
        if (!out) throw std::runtime_error("Cannot write " + name);
        std::cout << "Wrote " << name << " (800 by 500)\n";
    } catch (const std::exception& e) {
        std::cerr << e.what() << '\n';
        return 1;
    }
}
