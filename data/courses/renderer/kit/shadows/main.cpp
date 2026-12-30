#include <fstream>
#include <string>
#include "pass.hpp"

using namespace shadows;

void save(const char* filename, const Frame& image) {
    std::ofstream out(filename);
    ppm(out, image);
    out.close();
    if (!out) throw std::runtime_error(std::string("Cannot write ") + filename);
}

double number(const std::string& token, double lo, double hi) {
    std::size_t consumed = 0;
    double value = std::stod(token, &consumed);
    if (consumed != token.size() || !std::isfinite(value) || value < lo || value > hi)
        throw std::invalid_argument("Argument outside the supported range");
    return value;
}

int main(int argc, char** argv) {
    try {
        std::string mode = argc > 1 ? argv[1] : "soft";
        if (argc > 5 || (mode != "off" && mode != "hard" && mode != "soft" && mode != "raw"))
            throw std::invalid_argument("Check the mode and number of arguments");
        double size = argc > 2 ? number(argv[2], 32, 1024) : 768;
        if (size != std::floor(size)) throw std::invalid_argument("Size must be integral");
        double bias = argc > 3 ? number(argv[3], 0, 20) : .1;
        double angle = argc > 4 ? number(argv[4], -360, 360) : -42;
        Filter filter{mode == "soft" || mode == "raw" ? 1 : 0,
                      bias, mode != "off", mode != "raw"};

        Mesh mesh = observatory();
        Sun sun;
        DepthMap map = buildMap(mesh, sun, int(size));
        save("sun.ppm", depthPicture(map, sun));

        Vec eye = model({0, 4.4, -9}, 1, angle * std::acos(-1.0) / 180, {0, 0, 0});
        Camera cam{eye, {0, 1.75, 0}, 1450, 1600, 1000};
        Frame frame(cam.w, cam.h), mask(cam.w, cam.h, {48, 77, 122});
        sky(frame);
        cameraPass(frame, mask, cam, mesh, sun, map, filter);
        save("shadow.ppm", resolve(frame));
        save("visibility.ppm", resolve(mask));
        std::cout << "Wrote sun.ppm, visibility.ppm and shadow.ppm\n";
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n'
                  << "Usage: shadow [off|hard|soft|raw] [size 32..1024] "
                     "[bias 0..20] [orbit -360..360]\n";
        return 1;
    }
}
