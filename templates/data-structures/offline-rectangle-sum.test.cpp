// Stress test: rectangle_sums vs a scan of all points, on random small and degenerate inputs.
#define main template_demo_main
#include "offline-rectangle-sum.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(7);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 12, q = 1 + rng() % 12;               // n = 0 allowed: no points at all
        long long C = round % 3 == 0 ? 4 : round % 3 == 1 ? 20 : 1000000000;  // many ties, or huge coordinates
        auto coord = [&] { return (long long)(rng() % (C + 1)); };
        vector<Point> pts(n);
        for (auto &p : pts) p = {coord(), coord(), (long long)(rng() % 1000000001)};
        vector<Rect> rects(q);
        for (auto &r : rects) {
            long long a = coord(), b = coord(), c = coord(), d = coord();
            r = {min(a, b), min(c, d), max(a, b), max(c, d)};
        }
        vector<long long> got = rectangle_sums(pts, rects);
        for (int i = 0; i < q; ++i) {
            long long brute = 0;
            for (const auto &p : pts)
                if (rects[i].x1 <= p.x && p.x <= rects[i].x2 && rects[i].y1 <= p.y && p.y <= rects[i].y2) brute += p.w;
            assert(got[i] == brute);
        }
    }
    cout << "offline-rectangle-sum: ok\n";
    return 0;
}
