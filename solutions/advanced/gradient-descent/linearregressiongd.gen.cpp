// Test generator for the Linear Regression Gradient Descent Benchmark (repo benchmark; limits fixed by the note):
// 1 <= n <= 1e5, 0 <= epochs <= 1000, |x|, |y| <= 100 (at most 3 decimals), 0 < alpha < 2 / L where L is the
// largest eigenvalue of A = (1/n) [[sum x^2, sum x], [sum x, n]] (the smoothness constant of the loss), so the
// iteration does not diverge. Prints "n alpha epochs", then n lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, small integer x and y, alpha = s / L with s in (0, 1.9]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, epochs = 1000; shape by seed % 3: 0 noisy line, 1 every x = 100 (A singular), 2 x spread
//          over [-100, 100] with alpha = 1.9 / L (slow zigzag)
// Edge cases:
//   1. epochs = 0: the answer is "0 0"
//   2. n = 1: A is singular (every line through the point is optimal); GD moves toward one of them
//   3. the page's worked example: (0, 1), (1, 3), (2, 5), (3, 7), alpha = 0.05, 200 epochs
//   4. all x equal (A singular), alpha = 1 / L
//   5. all x = 0: only b moves; with alpha = 1 it reaches the mean of y in one step
//   6. alpha = 1.99 / L: just below the divergence threshold 2 / L
//   7. |x| = 100: L about 1e4, alpha about 1e-4 (feature scale)
//   8. negative slope with noise, 1000 epochs
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

double top_eigen(const vector<pair<double, double>>& p) {
    double n = p.size(), sx = 0, sxx = 0;
    for (auto& [x, y] : p) sx += x, sxx += x * x;
    double a = sxx / n, b = sx / n, d = 1;
    return (a + d) / 2 + sqrt((a - d) * (a - d) / 4 + b * b);
}
void print(const vector<pair<double, double>>& p, double s, int epochs, double alpha = -1) {
    if (alpha < 0) alpha = s / top_eigen(p);
    printf("%d %.12g %d\n", (int)p.size(), alpha, epochs);
    for (auto& [x, y] : p) printf("%.3f %.3f\n", x, y);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 29);
    vector<pair<double, double>> p;
    if (mode == "edge") {
        switch (seed) {
            case 1: p = {{1, 2}, {3, 4}}; print(p, 1, 0); break;
            case 2: p = {{2, 5}}; print(p, 1, 50); break;
            case 3: p = {{0, 1}, {1, 3}, {2, 5}, {3, 7}}; print(p, 0, 200, 0.05); break;
            case 4: p = {{3, 1}, {3, 4}, {3, 10}}; print(p, 1, 100); break;
            case 5: p = {{0, 1}, {0, 2}, {0, 6}}; print(p, 0, 5, 1.0); break;
            case 6: p = {{-2, 1}, {0, 0}, {1, 2}, {4, 3}}; print(p, 1.99, 1000); break;
            case 7: p = {{100, 3}, {-100, -1}, {99.5, 2}, {-99.5, 0}}; print(p, 1, 300); break;
            case 8:
                for (int i = 0; i < 20; ++i) p.push_back({i - 10.0, -3.0 * (i - 10) + 2 + rnd(-500, 500) / 1000.0});
                print(p, 1, 1000);
                break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = seed % 3;
        for (int i = 0; i < 100000; ++i) {
            double x = shape == 1 ? 100 : rnd(-100000, 100000) / 1000.0;
            double y = shape == 0 ? max(-100.0, min(100.0, 0.7 * x - 5 + rnd(-3000, 3000) / 1000.0)) : rnd(-100000, 100000) / 1000.0;
            p.push_back({x, y});
        }
        print(p, shape == 2 ? 1.9 : 1.0, 1000);
    } else {
        int n = rnd(1, 8);
        for (int i = 0; i < n; ++i) p.push_back({(double)rnd(-5, 5), (double)rnd(-10, 10)});
        print(p, rnd(1, 190) / 100.0, rnd(0, 60));
    }
    return 0;
}
