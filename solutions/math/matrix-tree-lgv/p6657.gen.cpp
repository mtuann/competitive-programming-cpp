// Generator for Luogu P6657: ./gen <seed> [small|edge|max]
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

static const vector<string> edge_cases = {
    "2\n3 2\n1 2\n2 3\n5 2\n1 3\n3 5\n",  // 1: the first two sample tests (3, 155); the third is in p6657.tests
    "1\n2 1\n1 1\n",                    // 2: one piece straight up: 1
    "1\n4 2\n2 2\n2 3\n",               // 3: two pieces start on the same cell: 0
    "1\n4 2\n1 3\n2 3\n",               // 4: two pieces end on the same cell: 0
    "1\n4 2\n2 1\n3 4\n",               // 5: b_1 < a_1, piece 1 cannot move left: 0
    "1\n5 5\n1 1\n2 2\n3 3\n4 4\n5 5\n",  // 6: full width, every piece forced straight: 1
    "1\n2 2\n1 1\n2 2\n",               // 7: smallest board with two pieces: 1
    "2\n6 3\n1 4\n2 5\n3 6\n6 1\n1 6\n",  // 8: two tests; a diagonal shift, then one piece across the board
};

int main(int argc, char **argv) {
    unsigned seed = argc > 1 ? static_cast<unsigned>(atoi(argv[1])) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 1000000007ULL + 6657);
    auto rnd = [&](int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    if (mode == "edge") {
        if (seed < 1 || seed > edge_cases.size()) return 3;
        fputs(edge_cases[seed - 1].c_str(), stdout);
        return 0;
    }
    int T = mode == "max" ? 5 : rnd(1, 3);
    printf("%d\n", T);
    for (int t = 0; t < T; ++t) {
        int n = mode == "max" ? 1000000 : rnd(2, 6);
        int m = mode == "max" ? 100 : rnd(1, min(n, 3));
        vector<int> a(m), b(m);
        bool distinct = mode == "max" || rnd(0, 2) > 0;  // usually distinct, so that most answers are nonzero
        auto pick = [&](vector<int> &v) {
            for (size_t i = 0; i < v.size(); ++i) {
                int x;
                do x = rnd(1, n);
                while (distinct && find(v.begin(), v.begin() + i, x) != v.begin() + i);
                v[i] = x;
            }
        };
        pick(a);
        pick(b);
        sort(a.begin(), a.end());
        sort(b.begin(), b.end());
        printf("%d %d\n", n, m);
        for (int i = 0; i < m; ++i) printf("%d %d\n", a[i], b[i]);
    }
    return 0;
}
