// Test generator for CF 95E Lucky Country (1 <= n, m <= 1e5; self-loops and repeated roads allowed).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", then m roads "u v".
//   small  n = 1..14, m = 1..14 random roads (some self-loops, some repeated)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by (seed - 1) % 3: 0 regions of sizes 1, 2, ..., 446 (the most distinct sizes)
//          plus singletons, built as paths; 1 every island alone (m = 1e5 self-loops); 2 random region sizes
//          from 1..300 built as paths, m padded with self-loops up to 1e5
// Edge cases:
//   1. first sample (answer 1)
//   2. second sample (answer -1)
//   3. n = 1, one self-loop (answer -1)
//   4. n = 4, four singletons (answer 3)
//   5. n = 7, one path of 7 (answer 0)
//   6. sizes 3 and 4 and 40 (answer 0: the region of 4 is lucky)
//   7. sizes 41, 3, 2 (no region is lucky; 44 needs 41 + 3: answer 1)
//   8. sizes 5 and 6 (no lucky sum: answer -1)
//   9. 77 singletons (answer 3)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned)(hi - lo + 1)); }

// islands 1..n split into consecutive regions of the given sizes (rest singletons), each a path;
// m is padded with self-loops to at least min_m (and at least 1)
void build(int n, const vector<int> &sizes, int min_m) {
    vector<pair<int, int>> e;
    int start = 1;
    for (int s : sizes) {
        for (int i = 0; i + 1 < s; ++i) e.push_back({start + i, start + i + 1});
        start += s;
    }
    while ((int)e.size() < max(min_m, 1)) {
        int v = rnd(1, n);
        e.push_back({v, v});
    }
    string out = to_string(n) + " " + to_string(e.size()) + "\n";
    for (auto [u, v] : e) out += to_string(u) + " " + to_string(v) + "\n";
    cout << out;
}

bool edge(int id) {
    switch (id) {
    case 1: cout << "4 3\n1 2\n2 3\n1 3\n"; return true;
    case 2: cout << "5 4\n1 2\n3 4\n4 5\n3 5\n"; return true;
    case 3: cout << "1 1\n1 1\n"; return true;
    case 4: build(4, {}, 1); return true;
    case 5: build(7, {7}, 1); return true;
    case 6: build(47, {3, 4, 40}, 1); return true;
    case 7: build(46, {41, 3, 2}, 1); return true;
    case 8: build(11, {5, 6}, 1); return true;
    case 9: build(77, {}, 1); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000;
        int shape = (int)((seed - 1) % 3);
        vector<int> sizes;
        if (shape == 0) {
            for (int s = 1, used = 0; used + s <= N; used += s, ++s) sizes.push_back(s);
            build(N, sizes, 1);
        } else if (shape == 1) {
            build(N, {}, N);
        } else {
            for (int used = 0;;) {
                int s = rnd(1, 300);
                if (used + s > N) break;
                sizes.push_back(s);
                used += s;
            }
            build(N, sizes, N);
        }
        return 0;
    }
    int n = rnd(1, 14), m = rnd(1, 14);
    cout << n << ' ' << m << '\n';
    for (int i = 0; i < m; ++i) {
        int u = rnd(1, n), v = rnd(0, 4) ? rnd(1, n) : u;
        cout << u << ' ' << v << '\n';
    }
    return 0;
}
