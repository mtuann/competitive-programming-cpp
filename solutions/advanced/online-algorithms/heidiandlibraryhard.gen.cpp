// Test generator for Codeforces 802A3 Heidi and Library (hard): 1 <= n, k <= 80, 1 <= a_i <= n, 0 <= c_i <= 1e6.
// Prints "n k", then a_1..a_n, then c_1..c_n (c_b is the price of book b).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, k <= n + 1, books from a small range, prices 0..10 (zeros and ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all n <= 12, so the
//          brute force, a DP over every library content, can judge them)
//   max    n = 80, prices up to 1e6; shape by seed % 4: 0 random books and k; 1 k = 2 with one very expensive
//          book among cheap ones (Belady is wrong); 2 the cyclic k + 1 pattern with k = 40; 3 k = 1
// Edge cases:
//   1. n = 1, k = 1
//   2-5. the four official samples (the fourth one defeats Belady)
//   6. all prices 0: the answer is 0
//   7. k = 1: only "the same book on consecutive days" is free
//   8. one book at 1e6 requested every third day among cheap ones, k = 2
//   9. 1 2 3 4 1 2 5 1 2 3 4 5 with k = 3 and price 1 everywhere: the unweighted optimum 7
//  10. k = n = 12: every book is bought once
//  11. prices 1e6 everywhere, the cyclic k + 1 pattern with k = 3 (the largest answers)
//  12. a book requested twice in a row and later again (the j = i + 1 refund plus a flow edge)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(int k, const vector<int>& a, const vector<int>& c) {
    printf("%d %d\n", (int)a.size(), k);
    for (size_t i = 0; i < a.size(); ++i) printf("%d%c", a[i], i + 1 == a.size() ? '\n' : ' ');
    for (size_t i = 0; i < c.size(); ++i) printf("%d%c", c[i], i + 1 == c.size() ? '\n' : ' ');
}
vector<int> cyclic(int n, int m) {
    vector<int> a(n);
    for (int i = 0; i < n; ++i) a[i] = i % m + 1;
    return a;
}
vector<int> prices(int n, int hi) {
    vector<int> c(n);
    for (int& x : c) x = rnd(0, hi);
    return c;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(1, {1}, {5}); break;
            case 2: print(80, {1, 2, 2, 1}, {1, 1, 1, 1}); break;
            case 3: print(1, {1, 2, 2, 1}, {1, 1, 1, 1}); break;
            case 4: print(2, {1, 2, 3, 1}, {1, 1, 1, 1}); break;
            case 5: print(2, {1, 2, 3, 1, 1, 1, 2}, {1, 10, 1, 0, 0, 0, 0}); break;
            case 6: print(2, {1, 2, 3, 1, 2, 3, 4, 1}, vector<int>(8, 0)); break;
            case 7: print(1, {1, 1, 2, 2, 2, 1, 3, 3, 1, 2}, {3, 1, 4, 1, 5, 9, 2, 6, 5, 3}); break;
            case 8: print(2, {1, 2, 3, 1, 4, 5, 1, 2, 3, 1, 6, 1}, {1000000, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0}); break;
            case 9: print(3, {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5}, vector<int>(12, 1)); break;
            case 10: {
                vector<int> a(12);
                for (int& x : a) x = rnd(1, 12);
                print(12, a, prices(12, 1000000));
                break;
            }
            case 11: print(3, cyclic(12, 4), vector<int>(12, 1000000)); break;
            case 12: print(2, {2, 2, 1, 3, 2, 1, 2}, {4, 7, 3, 0, 0, 0, 0}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 80, shape = (int)(seed % 4), k;
        vector<int> a(n), c = prices(n, 1000000);
        if (shape == 0) { for (int& x : a) x = rnd(1, rnd(2, n)); k = rnd(1, n); }
        else if (shape == 1) {
            for (int i = 0; i < n; ++i) a[i] = i % 3 == 0 ? 1 : rnd(2, 6);
            for (int b = 2; b <= n; ++b) c[b - 1] = rnd(0, 10);
            c[0] = 1000000, k = 2;
        } else if (shape == 2) { a = cyclic(n, 41); k = 40; }
        else { for (int& x : a) x = rnd(1, 5); k = 1; }
        print(k, a, c);
        return 0;
    }
    int n = rnd(1, 10), m = rnd(1, n);
    vector<int> a(n);
    for (int& x : a) x = rnd(1, m);
    print(rnd(1, n + 1), a, prices(n, 10));
    return 0;
}
