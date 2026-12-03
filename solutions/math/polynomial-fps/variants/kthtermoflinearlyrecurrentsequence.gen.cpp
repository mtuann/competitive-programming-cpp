// Test generator for Kth term of Linearly Recurrent Sequence (Library Checker kth_term_of_linearly_recurrent_sequence):
// d k, then a_0..a_(d-1) and c_1..c_d; 1 <= d <= 100000, 0 <= k <= 10^18, 0 <= a_i, c_i < MOD.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  d <= 6; by seed % 3: k < d (a given term), k <= 50, k up to 10^18; values small or anywhere
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    d = 100000; by seed % 2: k = 10^18; k = 2^59 - 1 (all bits 1: the odd branch every round)
// Edge cases:
//   1. the sample (2 5 / 1 1 / 1 1): Fibonacci, a_5 = 8
//   2. k = 0: the answer is a_0
//   3. k = d - 1: the last given term
//   4. d = 1: a geometric sequence a_0 c_1^k
//   5. all c_j = 0: every term from a_d on is 0
//   6. c_d = 0 only (the characteristic polynomial has a root 0)
//   7. k = 10^18 on Fibonacci
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string line(const vector<long long>& v) {
    string s;
    for (size_t i = 0; i < v.size(); ++i) s += to_string(v[i]) + (i + 1 < v.size() ? " " : "");
    return s + "\n";
}

void print(long long k, const vector<long long>& a, const vector<long long>& c) {
    fputs((to_string(a.size()) + " " + to_string(k) + "\n" + line(a) + line(c)).c_str(), stdout);
}

bool edge(int e) {
    switch (e) {
        case 1: print(5, {1, 1}, {1, 1}); break;
        case 2: print(0, {7, 3, 5}, {2, 9, 4}); break;
        case 3: print(2, {7, 3, 5}, {2, 9, 4}); break;
        case 4: print(1000000000000000000LL, {3}, {2}); break;
        case 5: print(10, {1, 2, 3}, {0, 0, 0}); break;
        case 6: print(17, {1, 2, 3}, {1, 1, 0}); break;
        case 7: print(1000000000000000000LL, {0, 1}, {1, 1}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int d;
    long long k, hi = MOD - 1;
    if (mode == "max") {
        d = 100000;
        k = seed % 2 ? (1LL << 59) - 1 : 1000000000000000000LL;
    } else {
        d = (int)rnd(1, 6);
        int shape = (int)(seed % 3);
        k = shape == 0 ? rnd(0, d - 1) : shape == 1 ? rnd(0, 50) : rnd(0, 1000000000000000000LL);
        if (seed % 2) hi = 3;
    }
    vector<long long> a(d), c(d);
    for (auto& x : a) x = rnd(0, hi);
    for (auto& x : c) x = rnd(0, hi);
    print(k, a, c);
}
