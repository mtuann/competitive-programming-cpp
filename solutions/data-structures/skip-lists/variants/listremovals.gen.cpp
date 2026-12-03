// Test generator for CSES List Removals (n <= 2e5, values 1..1e9, p_i in 1..n-i+1).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, values 1..9 or, for odd seeds, 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random positions; 1 always the last position; 2 always the middle
// Edge cases:
//   1. n = 1
//   2. always position 1 (the head's links shrink)
//   3. always the last position (links that end at "no node")
//   4. equal values everywhere (the positions, not the values, decide)
//   5. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(const vector<long long>& a, const vector<int>& p) {
    string s = to_string(a.size()) + "\n";
    for (size_t k = 0; k < a.size(); ++k) s += to_string(a[k]) + (k + 1 < a.size() ? " " : "\n");
    for (size_t k = 0; k < p.size(); ++k) s += to_string(p[k]) + (k + 1 < p.size() ? " " : "\n");
    fwrite(s.data(), 1, s.size(), stdout);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<long long> a;
    vector<int> p;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {42}, p = {1}; break;
            case 2: a = {5, 4, 3, 2, 1, 9}, p = {1, 1, 1, 1, 1, 1}; break;
            case 3: a = {5, 4, 3, 2, 1, 9}, p = {6, 5, 4, 3, 2, 1}; break;
            case 4: a = {7, 7, 7, 7}, p = {2, 3, 1, 1}; break;
            case 5: a = {2, 6, 1, 4, 2}, p = {3, 1, 3, 1, 1}; break;
            default: return 3;
        }
        print(a, p);
        return 0;
    }
    int n = mode == "max" ? 200000 : (int)rnd(1, 10);
    long long hi = mode == "max" || seed % 2 ? 1000000000 : 9;
    int shape = seed % 3;
    for (int k = 0; k < n; ++k) a.push_back(rnd(1, hi));
    for (int k = 0; k < n; ++k) {
        int len = n - k;
        p.push_back(mode != "max" || shape == 0 ? (int)rnd(1, len) : shape == 1 ? len : (len + 1) / 2);
    }
    print(a, p);
    return 0;
}
