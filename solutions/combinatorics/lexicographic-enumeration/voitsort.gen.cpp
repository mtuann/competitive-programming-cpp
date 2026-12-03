// Test generator for VN SPOJ VOITSORT: a permutation pi of 1..n and k; count the permutations with
// property TSort among the k consecutive ones (lexicographic order) starting at pi.
// Limits: n <= 1000, k <= 10^6 (30%: n, k <= 100; 30%: n, k <= 1000).
// Every generated input has at least k permutations from pi on (the statement does not say what
// happens past the last permutation, so that case is never generated).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  k 1..60; by seed % 3: random pi (n <= 8), a random TSort pi (n <= 8, so hits appear),
//          or n <= 13 with the last min(n, 10) values at most 40 steps before their descending
//          order (with n > 10 the run usually leaves the block of the last 10 positions)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000, k = 10^6; by seed % 4: prefix n, n-1, ..., 11 then 1..10 (a 990-deep stack
//          under every suffix, many TSort hits), the same with the suffix starting near its last
//          arrangement (the run crosses into the next block), the identity, or a random pi
// Edge cases:
//   1. the statement sample (4)
//   2. n = 1, k = 1 (1)
//   3. n = 10 (the whole permutation is the moving suffix), k = 10^6 from the identity
//   4. n = 11 with the last 10 values descending (the next permutation changes position 1)
//   5. n = 12, k = 1, pi = 12 11 ... 1 minus a swap (single check)
//   6. n = 3, k = 6: all six permutations (5 TSort: 231 is the only one that fails)
//   7. n = 13, prefix 13 12 10 (its stack has a gap: 10 pops alone, 12 and 13 pop together),
//      k = 1000
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &p, long long k) {
    string out = to_string(p.size()) + " " + to_string(k) + "\n";
    for (size_t i = 0; i < p.size(); ++i) out += to_string(p[i]) + (i + 1 == p.size() ? "\n" : " ");
    fputs(out.c_str(), stdout);
}

vector<int> identity(int n) {
    vector<int> p(n);
    iota(p.begin(), p.end(), 1);
    return p;
}

// how many permutations from p on, counting p, capped at cap
long long remaining(vector<int> p, long long cap) {
    long long c = 1;
    while (c < cap && next_permutation(p.begin(), p.end())) ++c;
    return c;
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 3, 4, 2}, 6); break;
        case 2: print({1}, 1); break;
        case 3: print(identity(10), 1000000); break;
        case 4: print({1, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2}, 100); break;
        case 5: print({12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 1, 2}, 1); break;
        case 6: print({1, 2, 3}, 6); break;
        case 7: print({13, 12, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11}, 1000); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 1000, kind = seed % 4;
        vector<int> p;
        if (kind == 0 || kind == 1) {
            for (int v = n; v >= 11; --v) p.push_back(v);
            for (int v = 1; v <= 10; ++v) p.push_back(v);
            // kind 1: last 10 nearly descending, so about half the run is in the next block
            if (kind == 1) sort(p.end() - 10, p.end(), greater<int>()), swap(p[n - 10], p[n - 9]);
        } else if (kind == 2) p = identity(n);
        else {
            p = identity(n), shuffle(p.begin(), p.end(), rng);
            if (p[0] == n) swap(p[0], p[1]);  // p[0] < n leaves at least (n - 1)! successors
        }
        print(p, 1000000);
        return 0;
    }
    int kind = seed % 3, n = (int)rnd(1, kind == 2 ? 13 : 8);
    vector<int> p = identity(n);
    if (kind == 0) shuffle(p.begin(), p.end(), rng);
    else if (kind == 1) {
        // a random stack-sortable (TSort) permutation by rejection, so the run starts on a hit
        while (true) {
            shuffle(p.begin(), p.end(), rng);
            vector<int> st;
            int need = 1;
            for (int x : p) {
                st.push_back(x);
                while (!st.empty() && st.back() == need) st.pop_back(), ++need;
            }
            if (st.empty()) break;
        }
    } else {
        // the last min(n, 10) values a few steps before their last (descending) arrangement
        shuffle(p.begin(), p.end(), rng);
        int t = min(n, 10);
        sort(p.end() - t, p.end(), greater<int>());
        for (int back = (int)rnd(0, 40); back > 0; --back) prev_permutation(p.end() - t, p.end());
    }
    long long k = rnd(1, 60);
    k = min(k, remaining(p, k));
    print(p, k);
}
