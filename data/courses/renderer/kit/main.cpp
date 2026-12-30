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
        double degrees = argc > 1 ? std::stod(argv[1]) : 27;
        if (!std::isfinite(degrees) || std::abs(degrees)>3600)
            throw std::invalid_argument("Choose an angle from -3600 to 3600");
        double angle = degrees * std::acos(-1.0)/180;
        Vec eye = model({0,4.4,-9},1,angle,{0,0,0});
        Frame frame(1600,1000);
        sky(frame);
        render(frame,observatory(),eye,{0,1.75,0},1450);
        std::ofstream out("hill.ppm");
        ppm(out,resolve(frame));
        out.close();
        if (!out) throw std::runtime_error("Cannot write hill.ppm");
        std::cout << "Wrote hill.ppm (800 by 500)\n";
    } catch (const std::exception& e) {
        std::cerr << e.what() << '\n';
        return 1;
    }
}
