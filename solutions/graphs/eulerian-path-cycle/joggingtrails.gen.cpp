// Test generator for UVa 10296 Jogging Trails (n <= 15 stations, m < 1000 trails, positive lengths (no upper bound is
// stated: the kit uses up to 1e9, so totals need long long), parallel trails allowed, every trail reachable from every
// other one, several cases ended by "0"; self-loops are not excluded by the statement, so the kit uses them).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..3 cases, n <= 6, m <= 8: a random connected set of trails, lengths 1..5 (ties) or 1..1e9; one case in
//          four leaves some stations without trails
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    50 cases with n = 15 and m = 999; shape by seed % 3: 0 random connected trails; 1 K15 minus 7 disjoint
//          edges (14 odd stations, the largest DP) repeated with parallel trails; 2 lengths up to 1e9
// Edge cases:
//   1. n = 1, one self-loop of length 5 (answer 5)
//   2. n = 2, one trail of length 7 (run it twice: 14)
//   3. two parallel trails 1-2 of lengths 3 and 5 (already even: 8)
//   4. the official sample (41)
//   5. a star: center 1, leaves 2..5 (four odd leaves, paired through the center)
//   6. trails only among stations 3, 4, 5 of n = 15 (isolated stations do not matter)
//   7. the direct trail between the two odd stations is long (100); the shortest path 1-3-2 (4) is used: 114
//   8. two cases in one file, the second much smaller than the first (state must be reset)
//   9. a self-loop on an odd station next to a path 1-2-3 (the loop does not change parities)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using R = tuple<int, int, long long>;
string out;

void add_case(int n, const vector<R> &e) {
    out += to_string(n) + " " + to_string(e.size()) + "\n";
    for (auto [a, b, c] : e) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
}

bool edge(int k) {
    switch (k) {
        case 1: add_case(1, {{1, 1, 5}}); break;
        case 2: add_case(2, {{1, 2, 7}}); break;
        case 3: add_case(2, {{1, 2, 3}, {2, 1, 5}}); break;
        case 4: add_case(4, {{1, 2, 3}, {2, 3, 4}, {3, 4, 5}, {1, 4, 10}, {1, 3, 12}}); break;
        case 5: add_case(5, {{1, 2, 4}, {1, 3, 1}, {1, 4, 6}, {5, 1, 2}}); break;
        case 6: add_case(15, {{3, 4, 2}, {4, 5, 3}, {5, 3, 4}}); break;
        case 7: add_case(4, {{1, 2, 100}, {1, 3, 2}, {3, 2, 2}, {1, 4, 3}, {4, 2, 3}}); break;
        case 8:
            add_case(6, {{1, 2, 9}, {2, 3, 9}, {3, 4, 9}, {4, 5, 9}, {5, 6, 9}});
            add_case(2, {{1, 2, 1}, {1, 2, 1}});
            break;
        case 9: add_case(3, {{1, 2, 2}, {2, 3, 3}, {1, 1, 4}}); break;
        default: return false;
    }
    out += "0\n";
    cout << out;
    return true;
}

// m random trails on stations lab[1..k] (k <= n), connected: every new trail touches an already used station.
vector<R> connected_trails(int n, int k, int m, long long W) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<R> e;
    vector<int> used = {lab[0]};
    for (int i = 1; i < k && (int)e.size() < m; ++i) {  // a spanning tree on the k chosen stations first
        e.emplace_back(used[rnd(0, used.size() - 1)], lab[i], rnd(1, W));
        used.push_back(lab[i]);
    }
    while ((int)e.size() < m) e.emplace_back(used[rnd(0, used.size() - 1)], used[rnd(0, used.size() - 1)], rnd(1, W));
    for (auto &[a, b, c] : e)
        if (rng() & 1) swap(a, b);
    shuffle(e.begin(), e.end(), rng);
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000033ULL + 11);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int shape = seed % 3;
        for (int t = 0; t < 50; ++t) {
            const int n = 15, m = 999;
            if (shape == 1) {
                vector<R> e;
                for (int a = 1; a <= n; ++a)
                    for (int b = a + 1; b <= n; ++b)
                        if (!(a % 2 == 1 && b == a + 1 && a < 15)) e.emplace_back(a, b, rnd(1, 1000));
                // 105 - 7 = 98 trails, 14 odd stations; add parallel copies in pairs to keep the parities
                while ((int)e.size() + 2 <= m) {
                    auto [a, b, c] = e[rnd(0, 97)];
                    e.emplace_back(a, b, rnd(1, 1000));
                    e.emplace_back(b, a, rnd(1, 1000));
                }
                e.emplace_back(15, 15, 1);  // 999 trails: one self-loop
                add_case(n, e);
            } else add_case(n, connected_trails(n, n, m, shape == 2 ? 1000000000LL : 1000));
        }
        out += "0\n";
        cout << out;
        return 0;
    }
    int cases = rnd(1, 3);
    for (int t = 0; t < cases; ++t) {
        int n = rnd(1, 6);
        int k = rnd(0, 3) == 0 ? rnd(1, n) : n;
        int m = rnd(max(1, k - 1), 8);
        add_case(n, connected_trails(n, k, m, rnd(0, 1) ? 5 : 1000000000LL));
    }
    out += "0\n";
    cout << out;
    return 0;
}
