// Test generator for ARC 069 F Flags: 2 <= N <= 10^4, 1 <= x_i, y_i <= 10^9.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N = 2..8, coordinates in 1..C with C random in 1..30 (many ties, x_i = y_i possible)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 10^4; shape by (seed - 1) % 4: 0 random in 1..10^9; 1 random in 1..3 * 10^4 (dense, answer small);
//          2 x_i = 1, y_i = 10^9 for half the flags, random for the rest; 3 x_i = i * 10^5, y_i = x_i + 1
// Edge cases:
//   1-3. the three statement samples
//   4. N = 2 at 1 and 10^9 both ways: answer 10^9 - 1 (the upper end of the binary search)
//   5. N = 2, x_i = y_i = 7 for both: answer 0
//   6. N = 3: (1, 2), (1, 2), (1, 2): answer 0 (two flags must share a point)
//   7. N = 4: (1, 10), (2, 11), (3, 12), (4, 13): answer 2 (for example 1, 3, 11, 13)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

void print(const vector<pair<int, int>> &f) {
    string out = to_string(f.size()) + '\n';
    for (auto [x, y] : f) out += to_string(x) + ' ' + to_string(y) + '\n';
    fputs(out.c_str(), stdout);
}

bool edge(int id) {
    switch (id) {
    case 1: print({{1, 3}, {2, 5}, {1, 9}}); return true;
    case 2: print({{2, 2}, {2, 2}, {2, 2}, {2, 2}, {2, 2}}); return true;
    case 3:
        print({{93, 6440}, {78, 6647}, {862, 11}, {8306, 9689}, {798, 99}, {801, 521}, {188, 206}, {6079, 971},
               {4559, 209}, {50, 94}, {92, 6270}, {5403, 560}, {803, 83}, {1855, 99}, {42, 504}, {75, 484},
               {629, 11}, {92, 122}, {3359, 37}, {28, 16}, {648, 14}, {11, 269}});
        return true;
    case 4: print({{1, 1000000000}, {1, 1000000000}}); return true;
    case 5: print({{7, 7}, {7, 7}}); return true;
    case 6: print({{1, 2}, {1, 2}, {1, 2}}); return true;
    case 7: print({{1, 10}, {2, 11}, {3, 12}, {4, 13}}); return true;
    default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> f;
    if (mode == "max") {
        const int n = 10000;
        int shape = (int)((seed - 1) % 4 + 4) % 4;
        for (int i = 1; i <= n; ++i) {
            if (shape == 0) f.push_back({rnd(1, 1000000000), rnd(1, 1000000000)});
            else if (shape == 1) f.push_back({rnd(1, 30000), rnd(1, 30000)});
            else if (shape == 2) f.push_back(i % 2 ? make_pair(1, 1000000000) : make_pair(rnd(1, 1000000000), rnd(1, 1000000000)));
            else f.push_back({i * 100000, i * 100000 + 1});
        }
        print(f);
        return 0;
    }
    int n = rnd(2, 8), c = rnd(1, 30);
    for (int i = 0; i < n; ++i) f.push_back({rnd(1, c), rnd(1, c)});
    print(f);
    return 0;
}
