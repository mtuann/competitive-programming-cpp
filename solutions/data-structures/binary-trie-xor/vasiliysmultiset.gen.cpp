// Test generator for CF 706D Vasiliy's Multiset (1 <= q <= 2e5, 1 <= x <= 1e9; the multiset starts as {0};
// "- x" only for a present x; at least one "?" query).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  q = 1..14 operations with values 1..15 (4 bits, so branches are shared and duplicates common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 2e5; shape by seed % 4: 0 random distinct-ish values up to 1e9 inserted then queried
//          (the most trie nodes), 1 one value inserted and erased again and again with queries between,
//          2 random mix of + - ? with values up to 1e9, 3 values with only the top bits set (2^29 + small)
// Edge cases:
//   1. only queries: the multiset is {0}, so ? x prints x
//   2. duplicates: + 5 + 5 - 5 ? 2 (one 5 is still there: 7)
//   3. dead branch: + 4 - 4 ? 3 (the node of 4 exists with cnt 0; the answer is 3 ^ 0 = 3)
//   4. largest values: + 1000000000 ? 1 ? 1000000000 ? 536870911
//   5. the CF sample (answers 11 10 14 13)
//   6. the page's worked example in 3 bits: + 5 + 2 + 6 ? 3 - 5 ? 3 (answers 6 5)
//   7. erase everything that was inserted, then query (only 0 left)
#include <cstdlib>
#include <iostream>
#include <map>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<char, int>> &ops) {
    string out = to_string(ops.size()) + "\n";
    for (auto [c, x] : ops) out += string(1, c) + " " + to_string(x) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({{'?', 1}, {'?', 7}, {'?', 1000000000}}); return true;
        case 2: print({{'+', 5}, {'+', 5}, {'-', 5}, {'?', 2}}); return true;
        case 3: print({{'+', 4}, {'-', 4}, {'?', 3}}); return true;
        case 4: print({{'+', 1000000000}, {'?', 1}, {'?', 1000000000}, {'?', 536870911}}); return true;
        case 5: print({{'+', 8}, {'+', 9}, {'+', 11}, {'+', 6}, {'+', 1}, {'?', 3}, {'-', 8}, {'?', 3}, {'?', 8}, {'?', 11}}); return true;
        case 6: print({{'+', 5}, {'+', 2}, {'+', 6}, {'?', 3}, {'-', 5}, {'?', 3}}); return true;
        case 7: print({{'+', 3}, {'+', 12}, {'+', 3}, {'-', 3}, {'-', 12}, {'-', 3}, {'?', 9}}); return true;
        default: return false;
    }
}

// random operations; "-" only for present values; ends with a "?" so there is at least one query
vector<pair<char, int>> randomOps(int q, int hi, int pPlus, int pMinus) {
    vector<pair<char, int>> ops;
    vector<int> live;
    for (int i = 0; i < q; ++i) {
        int r = (int)rnd(0, 99);
        if (i == q - 1) r = 100;
        if (r < pPlus) {
            int x = (int)rnd(1, hi);
            live.push_back(x);
            ops.push_back({'+', x});
        } else if (r < pPlus + pMinus && !live.empty()) {
            int at = (int)rnd(0, (long long)live.size() - 1);
            ops.push_back({'-', live[at]});
            live[at] = live.back();
            live.pop_back();
        } else ops.push_back({'?', (int)rnd(1, hi)});
    }
    return ops;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int Q = 200000;
        int shape = (int)(seed % 4);
        vector<pair<char, int>> ops;
        if (shape == 0) {
            for (int i = 0; i < Q - 1000; ++i) ops.push_back({'+', (int)rnd(1, 1000000000)});
            for (int i = 0; i < 1000; ++i) ops.push_back({'?', (int)rnd(1, 1000000000)});
        } else if (shape == 1) {
            int x = (int)rnd(1, 1000000000);
            for (int i = 0; i < Q / 3; ++i) ops.push_back({'+', x}), ops.push_back({'?', (int)rnd(1, 1000000000)}), ops.push_back({'-', x});
            ops.push_back({'?', x});
        } else if (shape == 2) {
            ops = randomOps(Q, 1000000000, 45, 25);
        } else {
            for (int i = 0; i < Q - 1; ++i) {
                int x = (1 << 29) + (int)rnd(0, 1000);
                ops.push_back({i % 3 == 2 ? '?' : '+', x});
            }
            ops.push_back({'?', 1});
        }
        print(ops);
        return 0;
    }
    print(randomOps((int)rnd(1, 14), 15, 45, 25));
    return 0;
}
