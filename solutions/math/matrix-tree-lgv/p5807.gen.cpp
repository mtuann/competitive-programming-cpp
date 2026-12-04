// Generator for Luogu P5807: ./gen <seed> [small|edge|max]
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

using namespace std;

static const vector<string> edge_cases = {
    "2\n1\n0\n2\n1 1\n1 2\n",                                         // 1: sample 1 (1, 0)
    "5\n3\n1 2\n1 3\n1 2\n3\n1 2\n1 1\n0\n3\n1 2\n1 1\n1 3\n3\n1 2\n1 3\n1 1\n3\n0\n0\n0\n",  // 2: sample 2
    "1\n1\n3 1 1 1\n",                                                // 3: three self-loops at room 1: 3! = 6
    "1\n2\n0\n2 2 2\n",                                               // 4: keys only in room 2: 0
    "1\n3\n2 2 3\n1 1\n1 1\n",                                        // 5: two loops through room 1: 2! = 2
    "1\n3\n1 2\n2 1 3\n1 2\n",                                        // 6: 1 -> 2 -> {1, 3}, 3 -> 2: deg(2) = 2
    "1\n4\n1 2\n1 1\n1 4\n1 3\n",                                     // 7: two separate cycles: 0
    "1\n3\n2 2 2\n2 1 1\n0\n",                                        // 8: parallel keys 1 -> 2 twice: 2! * 1! = 2
    "1\n3\n2 2 3\n2 3 3\n2 1 1\n",                                    // 9: in != out at room 3: 0
    "1\n2\n2 2 1\n2 1 2\n",                                           // 10: self-loops at both rooms
    "3\n2\n1 2\n1 1\n2\n1 1\n0\n2\n2 1 2\n1 1\n",                    // 11: several tests; the middle one is one self-loop at room 1 (1)
};

int main(int argc, char **argv) {
    unsigned seed = argc > 1 ? static_cast<unsigned>(atoi(argv[1])) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed * 1000003ULL + 5807);
    auto rnd = [&](int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); };
    if (mode == "edge") {
        if (seed < 1 || seed > edge_cases.size()) return 3;
        fputs(edge_cases[seed - 1].c_str(), stdout);
        return 0;
    }
    auto print_test = [&](int n, const vector<vector<int>> &keys) {
        printf("%d\n", n);
        for (int u = 1; u <= n; ++u) {
            printf("%d", static_cast<int>(keys[u].size()));
            for (int v : keys[u]) printf(" %d", v);
            printf("\n");
        }
    };
    // closed walk start -> ... -> start of the given length
    auto walk = [&](vector<vector<int>> &keys, int n, int start, int len) {
        int cur = start;
        for (int i = 1; i < len; ++i) {
            int nx = rnd(1, n);
            keys[cur].push_back(nx);
            cur = nx;
        }
        keys[cur].push_back(start);
    };
    if (mode == "max") {
        int shape = static_cast<int>(seed % 3);
        int T = shape == 2 ? 15 : 1;
        printf("%d\n", T);
        for (int t = 0; t < T; ++t) {
            int n = 100;
            vector<vector<int>> keys(n + 1);
            if (shape == 0) walk(keys, n, 1, 3141592);                       // one long closed walk
            else if (shape == 1) {                                             // room 1 has more than p = 1e6+3 keys: answer 0
                walk(keys, n, 1, 2000000);
                for (int i = 0; i < 1000010; ++i) keys[1].push_back(1);
            } else walk(keys, n, rnd(1, n), 200000);                          // 15 tests, 3e6 keys in total
            print_test(n, keys);
        }
        return 0;
    }
    int T = rnd(1, 3);
    printf("%d\n", T);
    for (int t = 0; t < T; ++t) {
        int n = rnd(1, 4);
        vector<vector<int>> keys(n + 1);
        int budget = rnd(0, 9), used = 0;
        while (used < budget) {
            int len = rnd(1, budget - used);
            walk(keys, n, rnd(0, 2) ? 1 : rnd(1, n), len);
            used += len;
        }
        if (rnd(0, 4) == 0) keys[rnd(1, n)].push_back(rnd(1, n));  // sometimes break the balance
        print_test(n, keys);
    }
    return 0;
}
