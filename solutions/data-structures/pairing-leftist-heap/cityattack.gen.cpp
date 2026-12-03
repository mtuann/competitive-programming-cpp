// Test generator for Luogu P3261 City Attack (n, m <= 3e5; f_i < i; a_i = 1 means multiply by v_i > 0;
// every strength stays within [-1e18, 1e18]).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n, m <= 8, h and s in -20..40, add in -10..10, multiply by 1..3 (strengths stay tiny)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 3e5; shape by seed % 3: 0 random tree; 1 a path 1-2-...-n with every knight starting at
//          the deep end (long walks, one heap absorbs every knight); 2 a caterpillar with knights spread out.
//          Strengths start in -1e9..1e9, adds are in -1e6..1e6 and at most 20 cities (ids 2..21) multiply by
//          2, so every strength stays below (1e9 + 3e5 * 1e6) * 2^20 < 4e17.
// Edge cases:
//   1. n = m = 1: strength equals the defense of city 1 (captured: ">=" not ">")
//   2. n = m = 1: strength one below the defense (dies at city 1, 0 cities)
//   3. a path where every knight's strength equals each defense in turn (">=" at every city)
//   4. negative defenses, strengths and adds
//   5. tag overflow: 70 cities multiply by 1e9 while every key stays 0; all die at city 1 (h_1 = 1), so the
//      pops push the overflowed tags (a signed tag is undefined behavior here)
//   6. strengths near +-1e18 (1e18 - 5 plus 5 is exactly 1e18)
//   7. a star: knights start at city 1 and at the leaves
//   8. tag composition: multiply and add on one path, knights starting at every depth (order of mul / add)
//   9. the statement sample
//  10. a pending add tag below an untouched root, then a multiply: the tag must become add * v (composition)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct City {
    long long h;
    int f, a;
    long long v;  // f, a, v unused for city 1
};
struct Knight {
    long long s;
    int c;
};
void print(const vector<City>& city, const vector<Knight>& kn) {
    string out = to_string(city.size()) + " " + to_string(kn.size()) + "\n";
    for (size_t i = 0; i < city.size(); ++i) out += to_string(city[i].h) + (i + 1 < city.size() ? " " : "\n");
    for (size_t i = 1; i < city.size(); ++i)
        out += to_string(city[i].f) + " " + to_string(city[i].a) + " " + to_string(city[i].v) + "\n";
    for (auto& k : kn) out += to_string(k.s) + " " + to_string(k.c) + "\n";
    cout << out;
}

const long long E18 = 1000000000000000000LL;

bool edge(int k) {
    switch (k) {
        case 1: print({{7, 0, 0, 0}}, {{7, 1}}); break;
        case 2: print({{7, 0, 0, 0}}, {{6, 1}}); break;
        case 3:  // knights 5 at city 4 -> +0 -> 5 at 3 -> *2 -> 10 at 2 -> -3 -> 7 at 1
            print({{7, 0, 0, 0}, {10, 1, 0, -3}, {5, 2, 1, 2}, {5, 3, 0, 0}}, {{5, 4}, {5, 4}, {4, 4}, {10, 2}, {9, 2}});
            break;
        case 4:
            print({{-5, 0, 0, 0}, {-20, 1, 0, -7}, {-3, 1, 0, -100}, {-30, 2, 1, 3}},
                  {{-10, 4}, {-30, 4}, {-31, 4}, {-1, 3}, {-3, 3}, {2, 2}});
            break;
        case 5: {
            vector<City> c = {{1, 0, 0, 0}};
            for (int i = 2; i <= 71; ++i) c.push_back({0, i - 1, 1, 1000000000});
            print(c, {{0, 71}, {0, 71}, {0, 71}, {0, 40}});
            break;
        }
        case 6:
            print({{E18, 0, 0, 0}, {-E18, 1, 0, 5}, {E18 - 5, 1, 1, 1}},
                  {{E18 - 5, 2}, {E18 - 6, 2}, {-E18, 2}, {E18, 3}, {E18 - 6, 3}, {E18, 1}});
            break;
        case 7:
            print({{3, 0, 0, 0}, {1, 1, 0, 2}, {4, 1, 1, 2}, {2, 1, 0, -1}, {0, 1, 0, 3}},
                  {{3, 1}, {2, 1}, {1, 2}, {0, 2}, {2, 3}, {5, 3}, {2, 4}, {4, 4}, {0, 5}, {-1, 5}});
            break;
        case 8: {
            vector<City> c = {{-100, 0, 0, 0}, {6, 1, 1, 2}, {3, 2, 0, 3}, {9, 3, 1, 3}, {2, 4, 0, -1}, {-50, 5, 1, 2}};
            vector<Knight> kn;
            for (int i = 1; i <= 6; ++i)
                for (int s = -2; s <= 10; s += 3) kn.push_back({s, i});
            print(c, kn);
            break;
        }
        case 9:
            print({{50, 0, 0, 0}, {20, 1, 1, 2}, {10, 2, 0, 5}, {10, 2, 0, -10}, {30, 1, 0, 10}},
                  {{20, 2}, {10, 3}, {40, 4}, {20, 4}, {35, 5}});
            break;
        case 10:  // knights 5, 6 at city 3 (+10), 0 at city 2 (*2); 15 hangs under 0 with add 10 pending
            print({{31, 0, 0, 0}, {-100, 1, 1, 2}, {-100, 2, 0, 10}}, {{5, 3}, {6, 3}, {0, 2}});
            break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<City> c;
    vector<Knight> kn;
    if (mode == "max") {
        const int N = 300000, M = 300000;
        int shape = seed % 3;
        for (int i = 1; i <= N; ++i) {
            City x;
            x.h = rnd(-1000000000, 1000000000);
            if (shape == 1) x.h = rnd(-2000000000, 0);  // most knights survive long walks
            x.f = i == 1 ? 0 : shape == 0 ? (int)rnd(1, i - 1) : shape == 1 ? i - 1 : (i % 2 == 0 ? max(1, i - 2) : i - 1);
            if (i >= 2 && i <= 21) x.a = 1, x.v = 2;
            else x.a = 0, x.v = rnd(-1000000, 1000000);
            c.push_back(x);
        }
        for (int k = 1; k <= M; ++k) kn.push_back({rnd(-1000000000, 1000000000), shape == 1 ? N - (int)rnd(0, 9) : (int)rnd(1, N)});
        print(c, kn);
        return 0;
    }
    int n = rnd(1, 8), m = rnd(1, 8);
    for (int i = 1; i <= n; ++i) {
        City x{rnd(-20, 40), i == 1 ? 0 : (int)rnd(1, i - 1), (int)rnd(0, 1), 0};
        x.v = x.a ? rnd(1, 3) : rnd(-10, 10);
        c.push_back(x);
    }
    for (int k = 1; k <= m; ++k) kn.push_back({rnd(-20, 40), (int)rnd(1, n)});
    print(c, kn);
    return 0;
}
