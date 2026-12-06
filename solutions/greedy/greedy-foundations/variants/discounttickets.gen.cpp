// Test generator for AtCoder ABC141 D "Powerful Discount Tickets" (1 <= N, M <= 1e5, 1 <= A_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N M", then A_1..A_N.
//   small  N <= 4, M <= 8, A in [1, 40] (odd values and ties are common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 1e5; prices by seed % 3: 0 random up to 1e9, 1 all 1e9, 2 one item 1e9 and the rest 1
// Edge cases:
//   1. N = 1, M = 1, A = 1 (0)
//   2. sample 1: 3 3 / 2 13 8 (9)
//   3. sample 2: 4 4 / 1 9 3 5 (6)
//   4. sample 3: one item 1e9, M = 1e5 tickets (0): prices reach 0 and stay there
//   5. sample 4: ten items of 1e9, one ticket (9500000000, beyond 32 bits)
//   6. 2 3 / 16 9 (8): all tickets on the priciest item would give 2 + 9 = 11
//   7. odd prices, ties: 3 2 / 7 7 7 (3 + 3 + 7 = 13)
//   8. more tickets than useful: 2 100 / 5 3 (0)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long m, const vector<long long> &a) {
    cout << a.size() << ' ' << m << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 == a.size() ? '\n' : ' ');
}

bool edge(int k) {
    switch (k) {
        case 1: print(1, {1}); return true;
        case 2: print(3, {2, 13, 8}); return true;
        case 3: print(4, {1, 9, 3, 5}); return true;
        case 4: print(100000, {1000000000}); return true;
        case 5: print(1, vector<long long>(10, 1000000000)); return true;
        case 6: print(3, {16, 9}); return true;
        case 7: print(2, {7, 7, 7}); return true;
        case 8: print(100, {5, 3}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    if (mode == "max") {
        const int n = 100000;
        for (int i = 0; i < n; ++i) {
            if (seed % 3 == 0) a.push_back(rnd(1, 1000000000));
            else if (seed % 3 == 1) a.push_back(1000000000);
            else a.push_back(i == 0 ? 1000000000 : 1);
        }
        print(100000, a);
        return 0;
    }
    int n = (int)rnd(1, 4);
    for (int i = 0; i < n; ++i) a.push_back(rnd(1, 40));
    print(rnd(1, 8), a);
    return 0;
}
