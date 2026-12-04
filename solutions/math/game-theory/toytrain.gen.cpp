// Test generator for IOI 2017 Toy Train (1 <= n <= 5000, n <= m <= 20000, every station has a track out, tracks
// distinct, self-loops allowed, at least one charging station). Prints the sample grader's input: "n m", a[], r[],
// then m lines "u v" (stations 0..n-1, a = 1 for Arezou, r = 1 for charging).
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  n <= 7 stations with 1..3 tracks out each (the brute force searches every choice of switches)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 3: 0 random, m = 20000; 1 the chain that needs about n / 2 rounds;
//          2 subtask-1 tracks (v = u or v = u + 1), one charging station, many rounds
// Edge cases:
//   1. n = 1: one charging station with its self-loop: 1
//   2. subtask 1 shape: a line with self-loops, charging only at the end; Borzou's station 3 keeps its self-loop:
//      0 0 0 0 1
//   3. Arezou owns every station (subtask 3): wins where she can reach a charging station on a cycle
//   4. Borzou owns every station (subtask 4): station 2 leaves the charging cycle 0 -> 1 -> 2 for the loop at 4: 0
//   5. one charging station whose only track leaves into a cycle without charging: 0 everywhere
//   6. the page's example: stations 3 and 6 can reach the charging station 4 but still lose (3 rounds): 1 1 1 0 0 0 0 0
//   7. the round chain with 4 levels: 0 everywhere, one level per round
//   8. the official example
//   9. complete graph on 4 stations with self-loops, owners alternate, charging station 2: Arezou's stations win
//      (go to 2 and loop there), Borzou's stations keep their own self-loops: 1 0 1 0
//  10. an Arezou charging station 3 whose two tracks lead to stations removed in rounds 1 and 2: 0 0 0 0
//      (in round 2 its counter must count only the tracks to stations still in play)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Test {
    int n;
    vector<int> a, r;
    vector<pair<int, int>> e;
};

void print(const Test& t) {
    cout << t.n << ' ' << t.e.size() << '\n';
    for (int i = 0; i < t.n; ++i) cout << t.a[i] << (i + 1 < t.n ? ' ' : '\n');
    for (int i = 0; i < t.n; ++i) cout << t.r[i] << (i + 1 < t.n ? ' ' : '\n');
    for (auto& [u, v] : t.e) cout << u << ' ' << v << '\n';
}

// y_k = 2k (Arezou, y_k -> y_k, y_k -> c_k), c_k = 2k - 1 (Borzou, charging, c_k -> c_k, c_k -> y_{k-1}),
// y_0 = 0 (Arezou, only its self-loop). Round k removes y_{k-1} and c_k.
Test chain(int K) {
    Test t;
    t.n = 2 * K + 1;
    t.a.assign(t.n, 1), t.r.assign(t.n, 0);
    t.e.push_back({0, 0});
    for (int k = 1; k <= K; ++k) {
        int y = 2 * k, c = 2 * k - 1;
        t.a[c] = 0, t.r[c] = 1;
        t.e.push_back({y, y}), t.e.push_back({y, c}), t.e.push_back({c, c}), t.e.push_back({c, y - 2});
    }
    return t;
}

Test random_test(int n, int maxdeg, int m_target) {
    Test t;
    t.n = n;
    t.a.resize(n), t.r.resize(n);
    for (int i = 0; i < n; ++i) t.a[i] = rnd(0, 1), t.r[i] = rnd(0, 3) == 0;
    t.r[rnd(0, n - 1)] = 1;
    set<pair<int, int>> seen;
    for (int u = 0; u < n; ++u) {
        int d = rnd(1, min(n, maxdeg));
        while (d > 0) {
            int v = rnd(0, n - 1);
            if (seen.insert({u, v}).second) t.e.push_back({u, v}), --d;
        }
    }
    while ((int)t.e.size() < m_target) {
        int u = rnd(0, n - 1), v = rnd(0, n - 1);
        if (seen.insert({u, v}).second) t.e.push_back({u, v});
    }
    shuffle(t.e.begin(), t.e.end(), rng);
    return t;
}

bool edge(int c) {
    Test t;
    switch (c) {
        case 1: t = {1, {0}, {1}, {{0, 0}}}; break;
        case 2: t = {5, {1, 0, 1, 0, 1}, {0, 0, 0, 0, 1}, {{0, 0}, {0, 1}, {1, 1}, {1, 2}, {2, 2}, {2, 3}, {3, 3}, {3, 4}, {4, 4}}}; break;
        case 3: t = {5, {1, 1, 1, 1, 1}, {0, 1, 0, 0, 0}, {{0, 1}, {1, 2}, {2, 0}, {3, 3}, {3, 0}, {4, 4}}}; break;
        case 4: t = {5, {0, 0, 0, 0, 0}, {0, 1, 0, 0, 0}, {{0, 1}, {1, 2}, {2, 0}, {3, 3}, {3, 0}, {4, 4}, {2, 4}}}; break;
        case 5: t = {4, {1, 1, 0, 1}, {1, 0, 0, 0}, {{0, 1}, {1, 2}, {2, 1}, {3, 0}, {3, 3}}}; break;
        case 6: t = {8, {1, 0, 1, 1, 0, 1, 1, 0}, {1, 0, 0, 0, 1, 0, 0, 0},
                     {{0, 1}, {0, 4}, {1, 0}, {1, 2}, {2, 0}, {2, 3}, {3, 4}, {3, 6}, {4, 3}, {4, 5}, {5, 7}, {6, 3}, {7, 5}}}; break;
        case 7: t = chain(4); break;
        case 8: t = {2, {0, 1}, {1, 0}, {{0, 0}, {0, 1}, {1, 0}, {1, 1}}}; break;
        case 9: {
            t = {4, {1, 0, 1, 0}, {0, 0, 1, 0}, {}};
            for (int u = 0; u < 4; ++u)
                for (int v = 0; v < 4; ++v) t.e.push_back({u, v});
            break;
        }
        case 10: t = {4, {1, 0, 1, 1}, {0, 1, 0, 1}, {{0, 0}, {1, 1}, {1, 0}, {2, 2}, {2, 1}, {3, 0}, {3, 2}}}; break;
        default: return false;
    }
    print(t);
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int shape = (int)(seed % 3);
        if (shape == 0) {
            print(random_test(5000, 4, 20000));
        } else if (shape == 1) {
            Test t = chain(2499);  // 4999 stations; station 4999 is an Arezou charging station with tracks to all
            t.n = 5000;
            t.a.push_back(1), t.r.push_back(1);
            for (int v = 0; v < 5000; ++v) t.e.push_back({4999, v});
            print(t);
        } else {
            Test t;
            t.n = 5000;
            t.a.resize(t.n), t.r.assign(t.n, 0);
            for (int i = 0; i < t.n; ++i) t.a[i] = rnd(0, 1);
            t.r[rnd(0, t.n - 1)] = 1;
            for (int u = 0; u < t.n; ++u) {
                bool self = u + 1 == t.n || rnd(0, 3) != 0, fwd = u + 1 < t.n && (!self || rnd(0, 1));
                if (self) t.e.push_back({u, u});
                if (fwd) t.e.push_back({u, u + 1});
            }
            print(t);
        }
        return 0;
    }
    print(random_test(rnd(1, 7), 3, 0));
    return 0;
}
