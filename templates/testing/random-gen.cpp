// Template: random test generator for stress testing (./gen <seed> [small|edge|max])
// Use when you write <name>.gen.cpp next to a solution and a brute force: one seed prints one input.
// Signal: the solution passes the samples but you do not trust it, and a slow brute force is easy.
// Assumes: C++17; rnd(lo, hi) needs lo <= hi; rnd_distinct needs hi - lo + 1 >= n.
// Exposes: rng (std::mt19937_64 seeded from argv), rnd(lo, hi), rnd_array(n, lo, hi),
//          shuffle_vec(v), rnd_permutation(n), rnd_distinct(n, lo, hi), print_line(v).
//          main() below is the skeleton: small = random small input, edge = the k-th fixed edge
//          case (exit 3 after the last), max = an input at the real limits.
// Complexity: O(n) for arrays and permutations, O(n log n) for distinct values.
// Main trap: std::uniform_int_distribution and std::shuffle give different numbers on different
//            compilers, so a seed would print another test on another machine; rnd and shuffle_vec
//            use rng() directly. Never seed from the clock: a failing seed must be reproducible.
// Links:
//   Notebook: https://mtuann.github.io/competitive-programming-cpp/notebook/stress-testing-workflow/

#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>

using namespace std;

mt19937_64 rng;

// Uniform-enough integer in [lo, hi] (the modulo bias is far below anything a test can notice).
long long rnd(long long lo, long long hi) {
    return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
}

vector<long long> rnd_array(int n, long long lo, long long hi) {
    vector<long long> a(n);
    for (auto &x : a) x = rnd(lo, hi);
    return a;
}

template <class T>
void shuffle_vec(vector<T> &v) {  // Fisher-Yates with rnd: same order on every compiler
    for (int i = (int)v.size() - 1; i > 0; --i) swap(v[i], v[rnd(0, i)]);
}

vector<long long> rnd_permutation(int n) {  // a random order of 1..n
    vector<long long> p(n);
    for (int i = 0; i < n; ++i) p[i] = i + 1;
    shuffle_vec(p);
    return p;
}

vector<long long> rnd_distinct(int n, long long lo, long long hi) {  // n different values in [lo, hi]
    vector<long long> a;
    if (hi - lo + 1 <= 2LL * n) {  // small range: shuffle the whole range and take a prefix
        for (long long x = lo; x <= hi; ++x) a.push_back(x);
        shuffle_vec(a);
        a.resize(n);
    } else {  // large range: draw until n values are new (expected fewer than 2n draws)
        set<long long> seen;
        while ((int)a.size() < n) {
            long long x = rnd(lo, hi);
            if (seen.insert(x).second) a.push_back(x);
        }
    }
    return a;
}

template <class T>
void print_line(const vector<T> &v) {
    for (size_t i = 0; i < v.size(); ++i) cout << v[i] << (i + 1 < v.size() ? ' ' : '\n');
    if (v.empty()) cout << '\n';
}

// ---- Skeleton for one problem: "n, then n values a_i" with 1 <= n <= 2e5, 1 <= a_i <= 1e9. ----

// Edge cases (one per k, small enough for the brute force):
//   1. n = 1   2. all values equal   3. sorted   4. reverse sorted   5. all values 1e9
bool edge(int k) {
    vector<long long> a;
    if (k == 1) a = {7};
    else if (k == 2) a = vector<long long>(5, 4);
    else if (k == 3) a = {1, 2, 3, 4, 5};
    else if (k == 4) a = {5, 4, 3, 2, 1};
    else if (k == 5) a = vector<long long>(6, 1000000000);
    else return false;
    cout << a.size() << '\n';
    print_line(a);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    vector<long long> a;
    if (mode == "max") {
        n = 200000;
        a = seed % 2 ? rnd_array(n, 1, 1000000000) : rnd_distinct(n, 1, 1000000000);
    } else {
        n = rnd(1, 8);
        a = rnd_array(n, 1, rnd(0, 3) == 0 ? 1000000000 : 10);  // sometimes huge values
    }
    cout << n << '\n';
    print_line(a);
    return 0;
}
