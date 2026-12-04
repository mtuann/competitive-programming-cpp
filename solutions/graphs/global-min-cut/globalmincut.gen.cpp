// Test generator for POJ 2914 Minimum Cut: several test cases, each "N M" then M lines "A B C" (0-based vertices,
// A != B, C > 0: C parallel edges between A and B). Print the global minimum cut of every case (0 if disconnected).
// The statement gives 2 <= N <= 500, 0 <= M <= N(N-1)/2 and no bound on C; the kit uses C up to 10^9 in a few cases
// (cut values above 2^31: long long).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..4 cases, N 2..9, random lines; by seed % 3: weights 1, weights 1..5, or a planted light cut between
//          two random halves; some pairs listed twice (they add up)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    one case N = 500, by seed % 3: every pair (124750 lines, C up to 1000), two dense halves joined by a few
//          light lines (planted cut), or a random tree plus 20000 lines; vertex numbers shuffled
// Edge cases:
//   1. the three samples (2, 1, 2)
//   2. N = 2, M = 0 (0: disconnected)
//   3. two triangles and nothing between them (0)
//   4. 0-2 (10), 1-3 (10), 2-3 (1): the answer is 1; a phase in index order would merge 2 and 3 first and print 10
//   5. the worked example of the topic page, 0-based (4)
//   6. a star with leaf weights 5, 3, 9, 4 (3: one leaf)
//   7. the complete graph on 6 vertices, every C = 10^9 (5 * 10^9: long long)
//   8. the same pair listed three times (1 0 2, 0 1 3, 1 0 4) plus vertex 2 hanging on 1 with C = 12 (9)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef tuple<int, int, long long> E;

string out;
void add_case(int n, vector<E> es, bool relabel) {
    if (relabel) {
        vector<int> p(n);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin(), p.end(), rng);
        for (auto &[a, b, c] : es) a = p[a], b = p[b];
        shuffle(es.begin(), es.end(), rng);
    }
    out += to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto &[a, b, c] : es) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
}

bool edge(int k) {
    switch (k) {
        case 1:
            add_case(3, {{0, 1, 1}, {1, 2, 1}, {2, 0, 1}}, false);
            add_case(4, {{0, 1, 1}, {1, 2, 1}, {2, 3, 1}}, false);
            add_case(8, {{0, 1, 1}, {0, 2, 1}, {0, 3, 1}, {1, 2, 1}, {1, 3, 1}, {2, 3, 1}, {4, 5, 1},
                         {4, 6, 1}, {4, 7, 1}, {5, 6, 1}, {5, 7, 1}, {6, 7, 1}, {4, 0, 1}, {7, 3, 1}}, false);
            break;
        case 2: add_case(2, {}, false); break;
        case 3: add_case(6, {{0, 1, 4}, {1, 2, 4}, {2, 0, 4}, {3, 4, 1}, {4, 5, 1}, {5, 3, 1}}, false); break;
        case 4: add_case(4, {{0, 2, 10}, {1, 3, 10}, {2, 3, 1}}, false); break;
        case 5:
            add_case(8, {{0, 1, 2}, {0, 4, 3}, {1, 2, 3}, {1, 4, 2}, {1, 5, 2}, {2, 3, 4},
                         {2, 6, 2}, {3, 6, 2}, {3, 7, 2}, {4, 5, 3}, {5, 6, 1}, {6, 7, 3}}, false);
            break;
        case 6: add_case(5, {{0, 1, 5}, {0, 2, 3}, {0, 3, 9}, {4, 0, 4}}, false); break;
        case 7: {
            vector<E> es;
            for (int a = 0; a < 6; ++a)
                for (int b = a + 1; b < 6; ++b) es.emplace_back(a, b, 1000000000LL);
            add_case(6, es, false);
            break;
        }
        case 8: add_case(3, {{1, 0, 2}, {0, 1, 3}, {1, 0, 4}, {2, 1, 12}}, false); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        if (!edge((int)seed)) return 3;
        fputs(out.c_str(), stdout);
        return 0;
    }
    if (mode == "max") {
        int n = 500, kind = seed % 3;
        vector<E> es;
        if (kind == 0) {
            for (int a = 0; a < n; ++a)
                for (int b = a + 1; b < n; ++b) es.emplace_back(a, b, rnd(1, 1000));
        } else if (kind == 1) {
            for (int a = 0; a < n; ++a)
                for (int b = a + 1; b < n; ++b)
                    if ((a < 250) == (b < 250) && rnd(0, 1)) es.emplace_back(a, b, rnd(500, 1000));
            for (int k = 0; k < 7; ++k) es.emplace_back((int)rnd(0, 249), (int)rnd(250, 499), rnd(1, 30));
        } else {
            for (int v = 1; v < n; ++v) es.emplace_back(v, (int)rnd(0, v - 1), rnd(1, 1000000000));
            while ((int)es.size() < 20000) {
                int a = (int)rnd(0, n - 1), b = (int)rnd(0, n - 1);
                if (a != b) es.emplace_back(a, b, rnd(1, 1000000000));
            }
        }
        add_case(n, es, true);
        fputs(out.c_str(), stdout);
        return 0;
    }
    int cases = (int)rnd(1, 4), kind = seed % 3;
    for (int t = 0; t < cases; ++t) {
        int n = (int)rnd(2, 9);
        int m = (int)rnd(0, n * (n - 1) / 2);
        vector<E> es;
        vector<int> half(n);
        for (int v = 0; v < n; ++v) half[v] = (int)rnd(0, 1);
        for (int i = 0; i < m; ++i) {
            int a = (int)rnd(0, n - 1), b = (int)rnd(0, n - 2);
            if (b >= a) ++b;
            if (kind == 2 && half[a] != half[b] && rnd(0, 3)) continue;  // few lines across the planted cut
            long long c = kind == 0 ? 1 : kind == 1 ? rnd(1, 5) : (half[a] == half[b] ? rnd(3, 9) : 1);
            es.emplace_back(a, b, c);
            if (rnd(0, 9) == 0) es.emplace_back(b, a, c);  // the same pair again
        }
        add_case(n, es, false);
    }
    fputs(out.c_str(), stdout);
}
