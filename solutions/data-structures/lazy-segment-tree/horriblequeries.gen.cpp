// Test generator for SPOJ HORRIBLE (T test cases, N <= 1e5, C <= 1e5 commands, 1 <= v <= 1e7, all values start at 0).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints T, then per test "N C" and C lines "0 p q v" or "1 p q".
//   small  T <= 3, N <= 12, C <= 12 (readable); v in 1..5 or up to 1e7
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    one test with N = C = 1e5; shape by seed % 3: 0 random, 1 every add on [1, N] with v = 1e7 and every
//          question [1, N] (sums near 1e17), 2 short ranges around the middle (many pushes)
// Edge cases:
//   1. N = 1: add, ask, add, ask
//   2. the sample of the statement (two adds overlap, then a point and a range question)
//   3. the worked example of the topic page on N = 8 (a tag stays on a node, then is pushed by a partial query)
//   4. two test cases: the second must start from zeros (a reused tree fails)
//   5. questions before any add (answer 0), and a question on [N, N]
//   6. p > q in a command (the solution and the brute force both swap)
//   7. sums above 2^31: 1e4 adds of 1e7 on the whole array of N = 1000
//   8. nested adds [1, N], [2, N - 1], [3, N - 2], ... then every one-element question (tags pushed to the leaves)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Cmd {
    int type;
    long long p, q, v;
};
struct Test {
    int n;
    vector<Cmd> cmds;
};
void print(const vector<Test> &ts) {
    cout << ts.size() << '\n';
    for (const Test &t : ts) {
        cout << t.n << ' ' << t.cmds.size() << '\n';
        for (const Cmd &c : t.cmds) {
            if (c.type == 0) cout << "0 " << c.p << ' ' << c.q << ' ' << c.v << '\n';
            else cout << "1 " << c.p << ' ' << c.q << '\n';
        }
    }
}
Cmd add(long long p, long long q, long long v) { return {0, p, q, v}; }
Cmd ask(long long p, long long q) { return {1, p, q, 0}; }

bool edge(int c) {
    const long long V = 10000000;
    switch (c) {
        case 1: print({{1, {add(1, 1, 5), ask(1, 1), add(1, 1, V), ask(1, 1)}}}); return true;
        case 2: print({{8, {add(2, 4, 26), add(4, 8, 80), add(4, 5, 20), ask(8, 8), add(5, 7, 14), ask(4, 8)}}}); return true;
        case 3: print({{8, {add(1, 8, 2), add(3, 6, 1), ask(4, 7), ask(1, 8), ask(3, 3)}}}); return true;
        case 4: print({{4, {add(1, 4, 3), ask(1, 4)}}, {4, {ask(1, 4), add(2, 3, 1), ask(1, 4)}}}); return true;
        case 5: print({{5, {ask(1, 5), ask(5, 5), add(5, 5, 7), ask(5, 5), ask(1, 4)}}}); return true;
        case 6: print({{6, {add(5, 2, 3), ask(6, 1), ask(4, 3)}}}); return true;
        case 7: {
            Test t{1000, {}};
            for (int k = 0; k < 10000; ++k) t.cmds.push_back(add(1, 1000, V));
            t.cmds.push_back(ask(1, 1000));
            t.cmds.push_back(ask(500, 500));
            print({t});
            return true;
        }
        case 8: {
            Test t{9, {}};
            for (int k = 1; k <= 5; ++k) t.cmds.push_back(add(k, 10 - k, k));
            for (int i = 1; i <= 9; ++i) t.cmds.push_back(ask(i, i));
            print({t});
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Test> ts;
    if (mode == "max") {
        const int N = 100000, C = 100000;
        const long long V = 10000000;
        int shape = seed % 3;
        Test t{N, {}};
        for (int i = 0; i < C; ++i) {
            bool upd = rnd(0, 1);
            if (shape == 1) t.cmds.push_back(upd ? add(1, N, V) : ask(1, N));
            else if (shape == 2) {
                long long p = rnd(N / 2 - 50, N / 2 + 50), q = p + rnd(0, 3);
                t.cmds.push_back(upd ? add(p, q, rnd(1, V)) : ask(p, q));
            } else {
                long long p = rnd(1, N), q = rnd(1, N);
                if (p > q) swap(p, q);
                t.cmds.push_back(upd ? add(p, q, rnd(1, V)) : ask(p, q));
            }
        }
        ts.push_back(t);
    } else {
        int T = rnd(1, 3);
        for (int k = 0; k < T; ++k) {
            int n = rnd(1, 12), c = rnd(1, 12);
            long long hi = rnd(0, 1) ? 5 : 10000000;
            Test t{n, {}};
            for (int i = 0; i < c; ++i) {
                long long p = rnd(1, n), q = rnd(p, n);
                t.cmds.push_back(rnd(0, 1) ? add(p, q, rnd(1, hi)) : ask(p, q));
            }
            ts.push_back(t);
        }
    }
    print(ts);
    return 0;
}
