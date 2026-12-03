// Test generator for Tricolor Pyramid: N, then a string of N letters from B, W, R (2 <= N <= 4 * 10^5).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 40, random colors
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 4 * 10^5 (or 3^11 + 1 = 177148 when seed % 3 == 0: every C(N - 1, i) but the ends is 0 mod 3)
// Edge cases (all N <= 3000, so the O(N^2) brute force is fast):
//   1. N = 3, "BWR" (the example of the topic page: the top is W)
//   2. N = 2, "RR": the smallest N, equal colors (the top is R)
//   3. N = 2, "BW": the sign (-1)^(N - 1) matters (the top is R)
//   4. N = 28 = 3^3 + 1: only the two end blocks count
//   5. N = 27 = 3^3: every C(26, i) is nonzero mod 3 (26 = 222 in base 3)
//   6. N = 2187 = 3^7, random colors; and all blocks the same color
//   7. N = 3000, random colors
//   8. N = 80 (79 = 2221 in base 3), a single W among B: its coefficient C(79, i) decides the top
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;
mt19937_64 rng;
string rnd_colors(int n) {
    string s(n, 'B');
    for (auto& c : s) c = "BWR"[rng() % 3];
    return s;
}
void print(const string& s) { printf("%zu\n%s\n", s.size(), s.c_str()); }
bool edge(int c) {
    rng.seed(c);
    switch (c) {
        case 1: print("BWR"); break;
        case 2: print("RR"); break;
        case 3: print("BW"); break;
        case 4: print(rnd_colors(28)); break;
        case 5: print(rnd_colors(27)); break;
        case 6: print(rng() % 2 ? rnd_colors(2187) : string(2187, 'W')); break;
        case 7: print(rnd_colors(3000)); break;
        case 8: { string s(80, 'B'); s[40] = 'W'; print(s); break; }
        default: return false;
    }
    return true;
}
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    rng.seed(seed);
    if (mode == "max") print(rnd_colors(seed % 3 == 0 ? 177148 : 400000));
    else print(rnd_colors(2 + rng() % 39));
}
