// Test generator for The Child and Binary Tree (Codeforces 438E): n m, then n distinct weights;
// 1 <= n, m <= 100000, 1 <= c_i <= 100000.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  m <= 30; by seed % 2: weights in [1, 10]; weights in [1, 40] (some above m)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 100000; by seed % 2: weights 1..100000 (all); 50000 random weights
// Edge cases:
//   1-2. the first two samples
//   3. weight 1 only: the Catalan numbers 1, 2, 5, 14, ...
//   4. every weight above m: all answers 0
//   5. m = 1, weight 1: one tree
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

void print(int m, const vector<long long>& c) { fputs((to_string(c.size()) + " " + to_string(m) + "\n" + line(c)).c_str(), stdout); }

vector<long long> distinct(int n, int hi) {
    vector<long long> all(hi);
    for (int i = 0; i < hi; ++i) all[i] = i + 1;
    for (int i = hi - 1; i > 0; --i) swap(all[i], all[rnd(0, i)]);
    return vector<long long>(all.begin(), all.begin() + n);
}

bool edge(int e) {
    switch (e) {
        case 1: print(3, {1, 2}); break;
        case 2: print(10, {9, 4, 3}); break;
        case 3: print(12, {1}); break;
        case 4: print(5, {6, 100000}); break;
        case 5: print(1, {1}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        print(100000, seed % 2 ? distinct(100000, 100000) : distinct(50000, 100000));
        return 0;
    }
    int hi = seed % 2 ? 10 : 40;
    print((int)rnd(1, 30), distinct((int)rnd(1, hi), hi));
}
