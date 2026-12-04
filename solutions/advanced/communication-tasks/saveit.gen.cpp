// Test generator for Saveit (IOI 2010): N <= 1000 cities, H <= 36 hubs (cities 0..H-1), distinct unordered
// pairs, every city reachable from every hub (the graph is connected).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N P H", then P lines "A B".
//   small  N in [1, 9], H in [1, min(N, 4)], a random tree plus a few extra edges, labels shuffled
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1000, H = 36; shape by seed % 4: 0 random tree + 3000 extra edges, 1 a path in random label
//          order (distances up to 999), 2 dense random (20 000 edges), 3 a 25 x 40 grid, labels shuffled
// Edge cases:
//   1. the statement's example, the official grader.in.1 (N = 5, P = 7, H = 3)
//   2. N = 1, H = 1, no edge: nothing to send, decode_bit is never called
//   3. N = 2, H = 1: one parent field, no hub row
//   4. N = 2, H = 2: one digit, a block of 8 bits padded with four zeros
//   5. N = 6, H = 2: exactly one full block of five digits
//   6. N = 7, H = 3: one full block and one block with a single digit
//   7. path 0-1-...-9, every city a hub (H = N = 10)
//   8. complete graph on 8 cities, H = 8: digits 0 (-1) and 1 (0) only
//   9. star with center 11 (not a hub), N = 12, H = 5
//  10. path 0-1-...-999, H = 36: parent 998 and depth 999 need all 10 bits
//  11. N = 1000, H = 1: only the parent array (9990 bits)
//  12. cycle of 1000 cities, H = 36: digits +1 and -1 on both halves
//  13. star with center 0, N = 1000, H = 36: the most bits, 65 990
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int h, vector<pair<int, int>> e, bool shuffle_labels) {
    if (shuffle_labels) {
        vector<int> lab(n);
        for (int i = 0; i < n; ++i) lab[i] = i;
        for (int i = n - 1; i > 0; --i) swap(lab[i], lab[rnd(0, i)]);
        for (auto &[a, b] : e) a = lab[a], b = lab[b];
        for (int i = (int)e.size() - 1; i > 0; --i) swap(e[i], e[rnd(0, i)]);
    }
    cout << n << ' ' << e.size() << ' ' << h << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

// A random tree on n vertices plus up to `extra` more distinct edges.
vector<pair<int, int>> random_graph(int n, long long extra) {
    set<pair<int, int>> s;
    vector<pair<int, int>> e;
    for (int v = 1; v < n; ++v) {
        int u = (int)rnd(0, v - 1);
        s.insert({u, v}), e.push_back({u, v});
    }
    long long most = 1LL * n * (n - 1) / 2 - (n - 1);
    extra = min(extra, most);
    while (extra > 0) {
        int a = (int)rnd(0, n - 1), b = (int)rnd(0, n - 1);
        if (a == b) continue;
        if (a > b) swap(a, b);
        if (s.insert({a, b}).second) e.push_back({a, b}), --extra;
    }
    return e;
}

vector<pair<int, int>> path(int n) {
    vector<pair<int, int>> e;
    for (int v = 1; v < n; ++v) e.push_back({v - 1, v});
    return e;
}

vector<pair<int, int>> star(int n, int center) {
    vector<pair<int, int>> e;
    for (int v = 0; v < n; ++v)
        if (v != center) e.push_back({center, v});
    return e;
}

bool edge(int k) {
    switch (k) {
        case 1: print(5, 3, {{0, 1}, {0, 2}, {0, 3}, {0, 4}, {1, 2}, {1, 3}, {1, 4}}, false); return true;
        case 2: print(1, 1, {}, false); return true;
        case 3: print(2, 1, {{0, 1}}, false); return true;
        case 4: print(2, 2, {{1, 0}}, false); return true;
        case 5: print(6, 2, {{0, 2}, {2, 1}, {1, 3}, {3, 4}, {4, 5}, {5, 0}}, false); return true;
        case 6: print(7, 3, {{0, 3}, {3, 1}, {1, 4}, {4, 2}, {2, 5}, {5, 6}, {6, 0}, {3, 4}}, false); return true;
        case 7: print(10, 10, path(10), false); return true;
        case 8: {
            vector<pair<int, int>> e;
            for (int a = 0; a < 8; ++a)
                for (int b = a + 1; b < 8; ++b) e.push_back({a, b});
            print(8, 8, e, false);
            return true;
        }
        case 9: print(12, 5, star(12, 11), false); return true;
        case 10: print(1000, 36, path(1000), false); return true;
        case 11: print(1000, 1, random_graph(1000, 500), false); return true;
        case 12: {
            vector<pair<int, int>> e = path(1000);
            e.push_back({999, 0});
            print(1000, 36, e, false);
            return true;
        }
        case 13: print(1000, 36, star(1000, 0), false); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 1000, h = 36;
        switch (seed % 4) {
            case 0: print(n, h, random_graph(n, 3000), true); break;
            case 1: print(n, h, path(n), true); break;
            case 2: print(n, h, random_graph(n, 20000), true); break;
            default: {
                vector<pair<int, int>> e;
                for (int r = 0; r < 25; ++r)
                    for (int c = 0; c < 40; ++c) {
                        int v = r * 40 + c;
                        if (c + 1 < 40) e.push_back({v, v + 1});
                        if (r + 1 < 25) e.push_back({v, v + 40});
                    }
                print(n, h, e, true);
            }
        }
        return 0;
    }
    int n = (int)rnd(1, 9), h = (int)rnd(1, min(n, 4));
    print(n, h, random_graph(n, rnd(0, 4)), true);
}
