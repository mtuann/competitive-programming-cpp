// Test generator for CSES Permutation Order (t <= 1000 tests, 1 <= n <= 20, 1 <= k <= n!).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t and t lines "1 n k" or "2 n p1 .. pn".
//   small  t <= 8, n <= 6, both query types, random k and random permutations
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 1000, n = 20; shape by seed % 3: 0 random k in [1, 20!] and random permutations,
//          1 k near 20! (the last permutations: every factorial digit at its maximum), 2 n random in [15, 20]
// Edge cases (n <= 8 for the next_permutation brute force):
//   1. the CSES sample
//   2. n = 1: "1 1 1" and "2 1 1"
//   3. k = 1 and k = n! for n = 8 (first and last), and their ranks
//   4. k = (n - 1)! and (n - 1)! + 1 for n = 7 (a block boundary: the first digit changes)
//   5. k = 2 and k = n! - 1 for n = 8 (only the last two positions swap)
//   6. every permutation of n = 3 by rank, then every rank back
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
long long fact(int n) { long long f = 1; for (int i = 2; i <= n; ++i) f *= i; return f; }

vector<string> q;
void kth(int n, long long k) { q.push_back("1 " + to_string(n) + " " + to_string(k)); }
void rank_of(const vector<int>& p) {
    string s = "2 " + to_string(p.size());
    for (int x : p) s += " " + to_string(x);
    q.push_back(s);
}
vector<int> random_perm(int n) {
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    shuffle(p.begin(), p.end(), rng);
    return p;
}
vector<int> nth_perm(int n, long long k) {   // by next_permutation, small n only
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    for (long long s = 1; s < k; ++s) next_permutation(p.begin(), p.end());
    return p;
}
void print() {
    cout << q.size() << '\n';
    for (auto& s : q) cout << s << '\n';
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: cout << "6\n1 4 1\n1 4 2\n2 4 1 2 3 4\n2 4 1 2 4 3\n1 5 42\n2 5 2 4 5 3 1\n"; return 0;
            case 2: kth(1, 1), rank_of({1}); break;
            case 3: kth(8, 1), kth(8, fact(8)), rank_of(nth_perm(8, 1)), rank_of(nth_perm(8, fact(8))); break;
            case 4: kth(7, fact(6)), kth(7, fact(6) + 1), rank_of(nth_perm(7, fact(6))), rank_of(nth_perm(7, fact(6) + 1)); break;
            case 5: kth(8, 2), kth(8, fact(8) - 1), rank_of(nth_perm(8, 2)); break;
            case 6:
                for (int k = 1; k <= 6; ++k) kth(3, k), rank_of(nth_perm(3, k));
                break;
            default: return 3;
        }
        print();
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        for (int i = 0; i < 1000; ++i) {
            int n = shape == 2 ? (int)rnd(15, 20) : 20;
            long long F = fact(n);
            long long k = shape == 1 ? F - rnd(0, 1000) : rnd(1, F);
            if (i % 2) kth(n, k);
            else rank_of(random_perm(n));
        }
        print();
        return 0;
    }
    int t = (int)rnd(1, 8);
    for (int i = 0; i < t; ++i) {
        int n = (int)rnd(1, 6);
        if (rnd(0, 1)) kth(n, rnd(1, fact(n)));
        else rank_of(random_perm(n));
    }
    print();
    return 0;
}
