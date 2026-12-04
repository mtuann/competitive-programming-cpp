// Test generator for Kattis "All Friends": several instances (blank line between them), each "n m" and m lines
// "a b" with 1 <= n <= 128, 1 <= a, b <= n, a != b, each pair at most once.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..3 instances, n <= 10, random densities
//   edge   edge case number <seed> from the list below (n <= 22: the brute force tests every subset); exit code 3
//          after the last one
//   max    8 instances with n = 128; shape by seed % 4: 0 mixed (no edges: 128; complete: 1; two cliques of 64; a
//          complete 4-partite graph with parts of 32: 32^4 maximal cliques), 1 random densities 1..99%, 2 dense
//          random graphs (90..99%), 3 Moon-Moser graphs on 126..128 vertices (3^42 maximal cliques); labels shuffled
// Edge cases:
//   1. the sample: 4
//   2. n = 1, m = 0: 1
//   3. two instances: n = 2 with the edge 1-2 (1), then n = 2 with no edge (2)
//   4. K16: 1
//   5. 16 people, no friendships: 16
//   6. the Moon-Moser graph on 15 vertices (complete 5-partite, parts of 3): 3^5 = 243
//   7. complete multipartite with parts 5, 5, 5, 2, 2, 2 (n = 21): exactly 1000, printed as a number
//   8. the same plus one isolated person (n = 22): 1001, "Too many maximal sets of friends."
//   9. complete 5-partite with parts of 4 (n = 20): 1024, too many
//  10. the path 1..16: 15
//  11. the cycle of length 16: 16
//  12. a triangle with a pendant at each corner (n = 6): 4
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using E = vector<pair<int, int>>;
bool first_instance = true;

void print(int n, E e, bool shuffle_labels) {
    vector<int> id(n + 1);
    iota(id.begin(), id.end(), 0);
    if (shuffle_labels) shuffle(id.begin() + 1, id.end(), rng), shuffle(e.begin(), e.end(), rng);
    if (!first_instance) printf("\n");
    first_instance = false;
    printf("%d %d\n", n, (int)e.size());
    for (auto [a, b] : e) {
        a = id[a], b = id[b];
        if (shuffle_labels && (rng() & 1)) swap(a, b);
        printf("%d %d\n", a, b);
    }
}
E random_edges(int n, int pct) {
    E e;
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b)
            if (rnd(0, 99) < pct) e.push_back({a, b});
    return e;
}
E multipartite(const vector<int> &parts) {               // people 1..sum, friends iff in different parts
    vector<int> part;
    for (int i = 0; i < (int)parts.size(); ++i) part.insert(part.end(), parts[i], i);
    E e;
    for (int a = 0; a < (int)part.size(); ++a)
        for (int b = a + 1; b < (int)part.size(); ++b)
            if (part[a] != part[b]) e.push_back({a + 1, b + 1});
    return e;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        E e;
        switch (seed) {
            case 1: print(5, {{1, 2}, {3, 4}, {2, 3}, {4, 5}}, false); break;
            case 2: print(1, {}, false); break;
            case 3: print(2, {{1, 2}}, false), print(2, {}, false); break;
            case 4: print(16, multipartite(vector<int>(16, 1)), false); break;
            case 5: print(16, {}, false); break;
            case 6: print(15, multipartite(vector<int>(5, 3)), false); break;
            case 7: print(21, multipartite({5, 5, 5, 2, 2, 2}), false); break;
            case 8: print(22, multipartite({5, 5, 5, 2, 2, 2}), false); break;
            case 9: print(20, multipartite(vector<int>(5, 4)), false); break;
            case 10:
                for (int a = 1; a < 16; ++a) e.push_back({a, a + 1});
                print(16, e, false);
                break;
            case 11:
                for (int a = 1; a <= 16; ++a) e.push_back({a, a % 16 + 1});
                print(16, e, false);
                break;
            case 12: print(6, {{1, 2}, {2, 3}, {1, 3}, {1, 4}, {2, 5}, {3, 6}}, false); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int shape = (int)(seed % 4);
        for (int t = 0; t < 8; ++t) {
            if (shape == 0) {
                int kind = t % 4;
                if (kind == 0) print(128, {}, true);
                if (kind == 1) print(128, multipartite(vector<int>(128, 1)), true);
                if (kind == 2) {
                    E e;
                    for (int a = 1; a <= 128; ++a)
                        for (int b = a + 1; b <= 128; ++b)
                            if ((a <= 64) == (b <= 64)) e.push_back({a, b});
                    print(128, e, true);
                }
                if (kind == 3) print(128, multipartite(vector<int>(4, 32)), true);
            }
            if (shape == 1) print(128, random_edges(128, (int)rnd(1, 99)), true);
            if (shape == 2) print(128, random_edges(128, (int)rnd(90, 99)), true);
            if (shape == 3) {
                int n = (int)rnd(126, 128);
                vector<int> parts(n / 3, 3);
                if (n % 3 == 1) parts.back() = 4;
                if (n % 3 == 2) parts.push_back(2);
                print(n, multipartite(parts), true);
            }
        }
        return 0;
    }
    int instances = (int)rnd(1, 3);
    for (int t = 0; t < instances; ++t) {
        int n = (int)rnd(1, 10);
        print(n, random_edges(n, (int)rnd(0, 100)), true);
    }
    return 0;
}
