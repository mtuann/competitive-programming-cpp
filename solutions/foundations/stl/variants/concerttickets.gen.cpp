// Test generator for CSES 1091 Concert Tickets (n, m <= 2e5, prices and budgets <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m", h_1 .. h_n, t_1 .. t_m.
//   small  n, m <= 8; the value range is 3, 10 or 1e9 (a small range forces equal prices, which
//          must be sold one copy at a time, and budgets below every price)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2e5; shape by seed % 3: 0 random, 1 every price equal (erase one copy each time),
//          2 every budget 1e9 (always the most expensive ticket left)
// Edge cases:
//   1. n = m = 1, the budget is below the price (answer -1)
//   2. n = m = 1, the budget equals the price
//   3. one ticket, three customers with the same budget (price, -1, -1: sold only once)
//   4. all prices equal, more customers than tickets
//   5. prices and budgets 1e9
//   6. every budget below every price (all -1)
//   7. the largest price <= budget, not the smallest: prices 3 5 8, budgets 4 7 10 10
//   8. budgets in decreasing order over duplicate prices
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void line(const vector<long long> &v) {
    for (size_t i = 0; i < v.size(); ++i) cout << v[i] << (i + 1 < v.size() ? ' ' : '\n');
}
void print(const vector<long long> &h, const vector<long long> &t) {
    cout << h.size() << ' ' << t.size() << '\n';
    line(h);
    line(t);
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({5}, {4}); return true;
        case 2: print({5}, {5}); return true;
        case 3: print({5}, {6, 6, 6}); return true;
        case 4: print({4, 4, 4}, {4, 9, 4, 4}); return true;
        case 5: print({B, B, 1}, {B, B, B, B}); return true;
        case 6: print({10, 20, 30}, {1, 9, 5}); return true;
        case 7: print({3, 5, 8}, {4, 7, 10, 10}); return true;
        case 8: print({2, 2, 5, 5, 9}, {9, 8, 5, 5, 2, 2}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> h, t;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) h.push_back(shape == 1 ? 500000000 : rnd(1, B));
        for (int i = 0; i < N; ++i) t.push_back(shape == 2 ? B : rnd(1, B));
    } else {
        int n = rnd(1, 8), m = rnd(1, 8);
        const long long his[] = {3, 10, 1000000000};
        long long hi = his[rnd(0, 2)];
        for (int i = 0; i < n; ++i) h.push_back(rnd(1, hi));
        for (int i = 0; i < m; ++i) t.push_back(rnd(1, hi));
    }
    print(h, t);
    return 0;
}
