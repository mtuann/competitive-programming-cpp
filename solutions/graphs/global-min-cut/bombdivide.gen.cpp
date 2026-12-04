// Test generator for UVa 10989 Bomb, Divide and Conquer: the number of cases, then per case n, m and m lines
// "a b cost" (cities 1..n, two different cities, cost 1..1000). Print "Case #x: " and the cheapest set of roads whose
// removal disconnects some pair of cities. The statement gives 2 <= n <= 150, 0 <= m <= n(n-1)/2; the kit never
// repeats a pair of cities (the bound on m suggests at most one road per pair).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  1..4 cases, n 2..9, distinct random pairs; by seed % 3: costs 1..1000, costs 1..3, or a planted cheap cut
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    10 cases with n = 150 and every pair (11175 roads), costs 1..1000 or a planted cut; city numbers shuffled
// Edge cases:
//   1. the sample (99, 30, 30, 0)
//   2. n = 2 and no road (0)
//   3. n = 2, one road of cost 1000 (1000)
//   4. a path 1-2-...-6 with costs 9 8 1 8 9 (1)
//   5. a cycle of 5 roads of cost 1000 (2000)
//   6. the complete graph on 12 cities, every cost 1000 (11000)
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
typedef tuple<int, int, int> E;

vector<string> cases;
void add_case(int n, vector<E> es, bool relabel) {
    if (relabel) {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin() + 1, p.end(), rng);
        for (auto &[a, b, c] : es) a = p[a], b = p[b];
        shuffle(es.begin(), es.end(), rng);
    }
    string s = to_string(n) + "\n" + to_string(es.size()) + "\n";
    for (auto &[a, b, c] : es) s += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    cases.push_back(s);
}

vector<E> random_case(int n, int kind) {
    vector<E> es;
    vector<int> half(n + 1);
    for (int v = 1; v <= n; ++v) half[v] = (int)rnd(0, 1);
    int keep = (int)rnd(0, 100);
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) {
            if ((int)rnd(1, 100) > keep) continue;
            if (kind == 2 && half[a] != half[b] && rnd(0, 3)) continue;
            int c = kind == 0 ? (int)rnd(1, 1000) : kind == 1 ? (int)rnd(1, 3) : (half[a] == half[b] ? (int)rnd(200, 1000) : (int)rnd(1, 20));
            if (rnd(0, 1)) es.emplace_back(a, b, c);
            else es.emplace_back(b, a, c);
        }
    shuffle(es.begin(), es.end(), rng);
    return es;
}

bool edge(int k) {
    switch (k) {
        case 1:
            add_case(5, {{1, 2, 100}, {2, 3, 299}, {3, 5, 400}, {5, 4, 99}}, false);
            add_case(3, {{1, 2, 10}, {2, 3, 20}, {1, 3, 40}}, false);
            add_case(4, {{1, 2, 10}, {2, 3, 100}, {3, 4, 10}, {4, 1, 100}, {1, 3, 10}}, false);
            add_case(3, {{1, 2, 1000}}, false);
            break;
        case 2: add_case(2, {}, false); break;
        case 3: add_case(2, {{1, 2, 1000}}, false); break;
        case 4: add_case(6, {{1, 2, 9}, {2, 3, 8}, {3, 4, 1}, {4, 5, 8}, {5, 6, 9}}, false); break;
        case 5: add_case(5, {{1, 2, 1000}, {2, 3, 1000}, {3, 4, 1000}, {4, 5, 1000}, {5, 1, 1000}}, false); break;
        case 6: {
            vector<E> es;
            for (int a = 1; a <= 12; ++a)
                for (int b = a + 1; b <= 12; ++b) es.emplace_back(a, b, 1000);
            add_case(12, es, false);
            break;
        }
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
    } else if (mode == "max") {
        for (int t = 0; t < 10; ++t) {
            int n = 150;
            vector<E> es;
            int kind = (int)((seed + t) % 2);
            vector<int> half(n + 1);
            for (int v = 1; v <= n; ++v) half[v] = (int)rnd(0, 1);
            for (int a = 1; a <= n; ++a)
                for (int b = a + 1; b <= n; ++b)
                    es.emplace_back(a, b, kind == 0 ? (int)rnd(1, 1000) : (half[a] == half[b] ? (int)rnd(500, 1000) : (int)rnd(1, 2)));
            add_case(n, es, true);
        }
    } else {
        int cnt = (int)rnd(1, 4);
        for (int t = 0; t < cnt; ++t) {
            int n = (int)rnd(2, 9);
            add_case(n, random_case(n, (int)(seed % 3)), false);
        }
    }
    string out = to_string(cases.size()) + "\n";
    for (auto &s : cases) out += s;
    fputs(out.c_str(), stdout);
}
