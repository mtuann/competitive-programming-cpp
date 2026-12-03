// Test generator for SPOJ ORDERSET (1 <= Q <= 2e5 operations I x, D x, K k, C x; |x| <= 1e9, 1 <= k <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  Q = 1..14 operations, values -5..5, k in 1..6 (repeated inserts, absent deletes, k past the size)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    Q = 2e5; shape by seed % 3: 0 inserts of random values up to 1e9 then K / C queries
//          (the largest set), 1 random mix of the four operations, 2 increasing inserts with
//          K at the current size and C at the extremes
// Edge cases:
//   1. queries on an empty set: K 1 -> invalid, C 0 -> 0
//   2. the SPOJ sample (duplicate insert of -1, K past the size)
//   3. delete an absent value, then K 1
//   4. extreme values -1e9 and 1e9: C -1000000000 counts nothing, C 1000000000 counts the rest
//   5. k = size, k = size + 1 (the last valid and the first invalid rank) and k = 1e9
//   6. the page's worked example: the ten keys, K 6 (= find_by_order(5) = 50), C 70 (= 7)
//   7. insert, delete everything, query again (empty after deletes)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<char, long long>> &ops) {
    string out = to_string(ops.size()) + "\n";
    for (auto [c, x] : ops) out += string(1, c) + " " + to_string(x) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print({{'K', 1}, {'C', 0}}); return true;
        case 2: print({{'I', -1}, {'I', -1}, {'I', 2}, {'C', 0}, {'K', 2}, {'D', -1}, {'K', 1}, {'K', 2}}); return true;
        case 3: print({{'I', 4}, {'D', 7}, {'K', 1}, {'C', 5}}); return true;
        case 4: print({{'I', -1000000000}, {'I', 1000000000}, {'I', 0}, {'C', -1000000000}, {'C', 1000000000}, {'K', 3}, {'K', 1}}); return true;
        case 5: print({{'I', 3}, {'I', 1}, {'I', 2}, {'K', 3}, {'K', 4}, {'K', 1000000000}}); return true;
        case 6: {
            vector<pair<char, long long>> ops;
            for (int x : {41, 20, 65, 11, 29, 50, 91, 32, 72, 99}) ops.push_back({'I', x});
            ops.push_back({'K', 6});
            ops.push_back({'C', 70});
            print(ops);
            return true;
        }
        case 7: print({{'I', 5}, {'I', 6}, {'D', 5}, {'D', 6}, {'K', 1}, {'C', 100}}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<char, long long>> ops;
    if (mode == "max") {
        const int Q = 200000, V = 1000000000;
        int shape = (int)(seed % 3);
        if (shape == 0) {
            for (int i = 0; i < Q - 50000; ++i) ops.push_back({'I', rnd(-V, V)});
            for (int i = 0; i < 50000; ++i) ops.push_back(i % 2 ? make_pair('K', rnd(1, Q)) : make_pair('C', rnd(-V, V)));
        } else if (shape == 1) {
            for (int i = 0; i < Q; ++i) {
                const char t[] = "IIDKC";
                char c = t[rnd(0, 4)];
                ops.push_back({c, c == 'K' ? rnd(1, Q / 4) : rnd(-1000, 1000) * 1000000});
            }
        } else {
            int size = 0;
            for (int i = 0; i < Q; ++i) {
                if (i % 4 != 3) ops.push_back({'I', -V + 3LL * i}), ++size;
                else ops.push_back(i % 8 == 3 ? make_pair('K', (long long)size) : make_pair('C', (i % 16 == 7) ? (long long)V : -V));
            }
        }
        print(ops);
        return 0;
    }
    int q = (int)rnd(1, 14);
    for (int i = 0; i < q; ++i) {
        const char t[] = "IIIDKC";
        char c = t[rnd(0, 5)];
        ops.push_back({c, c == 'K' ? rnd(1, 6) : rnd(-5, 5)});
    }
    print(ops);
    return 0;
}
