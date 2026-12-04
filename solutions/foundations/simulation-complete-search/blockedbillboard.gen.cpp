// Test generator for Blocked Billboard (USACO 759): three rectangles, coordinates in [-1000, 1000],
// lower-left then upper-right corner (x1 < x2, y1 < y2); the two billboards share no positive area.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints three lines "x1 y1 x2 y2": billboard 1, 2, truck.
//   small  coordinates in [-5, 5]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    coordinates up to +-1000; shape by seed % 3: 0 random, 1 a truck covering everything,
//          2 two 1000 x 2000 billboards side by side (they touch) and a random truck
// Edge cases:
//   1. the USACO sample (answer 17)
//   2. the truck misses both billboards (left of them: x-overlap negative, y-overlap positive)
//   3. the truck misses both, diagonally (both overlaps negative: their product is positive)
//   4. the truck covers both billboards completely (answer 0)
//   5. the truck touches a billboard along an edge only (no area hidden)
//   6. the truck sits strictly inside billboard 1
//   7. the two billboards touch along an edge and the truck covers the shared edge
//   8. the truck crosses billboard 1 as a horizontal band (sticks out on both sides)
//   9. the largest coordinates: two billboards of 1000 x 2000 cells side by side, the truck over the middle
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>

using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct R { int x1, y1, x2, y2; };

void print(R a, R b, R t) {
    for (R r : {a, b, t}) cout << r.x1 << ' ' << r.y1 << ' ' << r.x2 << ' ' << r.y2 << '\n';
}

R random_rect(int lo, int hi) {
    int x1 = rnd(lo, hi - 1), x2 = rnd(x1 + 1, hi), y1 = rnd(lo, hi - 1), y2 = rnd(y1 + 1, hi);
    return {x1, y1, x2, y2};
}

bool overlap(R a, R b) { return max(a.x1, b.x1) < min(a.x2, b.x2) && max(a.y1, b.y1) < min(a.y2, b.y2); }

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2, 3, 5}, {6, 0, 10, 4}, {2, 1, 8, 3}); break;
        case 2: print({0, 0, 3, 3}, {5, 0, 8, 3}, {-6, 1, -2, 2}); break;
        case 3: print({0, 0, 3, 3}, {5, 5, 8, 8}, {-4, -4, -1, -1}); break;
        case 4: print({0, 0, 3, 3}, {5, 1, 8, 2}, {-1, -1, 9, 4}); break;
        case 5: print({0, 0, 3, 3}, {5, 0, 8, 3}, {3, 0, 5, 3}); break;
        case 6: print({0, 0, 10, 10}, {20, 0, 30, 10}, {2, 3, 4, 7}); break;
        case 7: print({0, 0, 4, 4}, {4, 0, 8, 4}, {3, 1, 5, 2}); break;
        case 8: print({0, 0, 4, 6}, {10, 10, 12, 12}, {-2, 2, 6, 3}); break;
        case 9: print({-1000, -1000, 0, 1000}, {0, -1000, 1000, 1000}, {-500, -1000, 500, 1000}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int B = mode == "max" ? 1000 : 5;
    int shape = mode == "max" ? (int)(seed % 3) : 0;
    if (shape == 2) {
        print({-1000, -1000, 0, 1000}, {0, -1000, 1000, 1000}, random_rect(-B, B));
        return 0;
    }
    R a = random_rect(-B, B), b = random_rect(-B, B);
    while (overlap(a, b)) b = random_rect(-B, B);
    R t = shape == 1 ? R{-1000, -1000, 1000, 1000} : random_rect(-B, B);
    print(a, b, t);
    return 0;
}
