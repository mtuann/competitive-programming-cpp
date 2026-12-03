// Test generator for CSES Concert Tickets (n, m <= 2e5, prices and limits 1..1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n, m <= 8, prices from 1..6 (many equal prices) or, for odd seeds, from 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2e5; shape by seed % 3: 0 random; 1 every price equal (one key value, 2e5 copies);
//          2 increasing prices, customers with limit 1e9 (each takes the largest)
// Edge cases:
//   1. n = m = 1, the limit below the price (-1)
//   2. a limit equal to a price (the ticket is sold)
//   3. three equal prices, four customers (the copies are sold one by one, then -1)
//   4. the bounds: prices 1 and 1e9, limits 1, 1e9, 1e9
//   5. more customers than tickets, all limits large
//   6. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(const vector<long long>& h, const vector<long long>& t) {
    string s = to_string(h.size()) + " " + to_string(t.size()) + "\n";
    for (size_t k = 0; k < h.size(); ++k) s += to_string(h[k]) + (k + 1 < h.size() ? " " : "\n");
    for (size_t k = 0; k < t.size(); ++k) s += to_string(t[k]) + (k + 1 < t.size() ? " " : "\n");
    fwrite(s.data(), 1, s.size(), stdout);
}
const long long MX = 1000000000;

bool edge(int c) {
    switch (c) {
        case 1: print({5}, {4}); return true;
        case 2: print({3, 9, 6}, {6, 6, 9}); return true;
        case 3: print({4, 4, 4}, {4, 5, 9, 4}); return true;
        case 4: print({1, MX}, {1, MX, MX}); return true;
        case 5: print({2, 7, 1}, {MX, MX, MX, MX, MX}); return true;
        case 6: print({5, 3, 7, 8, 5}, {4, 8, 3}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> h, t;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        for (int k = 0; k < N; ++k) {
            h.push_back(shape == 0 ? rnd(1, MX) : shape == 1 ? 777 : (long long)k * 5000 + 1);
            t.push_back(shape == 0 ? rnd(1, MX) : shape == 1 ? rnd(700, 800) : MX);
        }
    } else {
        int n = rnd(1, 8), m = rnd(1, 8);
        long long hi = seed % 2 ? MX : 6;
        for (int k = 0; k < n; ++k) h.push_back(rnd(1, hi));
        for (int k = 0; k < m; ++k) t.push_back(rnd(1, hi));
    }
    print(h, t);
    return 0;
}
