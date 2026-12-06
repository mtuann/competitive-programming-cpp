// Test generator for Codeforces 802A2 Heidi and Library (medium): 1 <= n, k <= 400000, 1 <= a_i <= n.
// Prints "n k", then a_1..a_n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, k <= n + 1, books from a small range (many repeats)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all n <= 12, so the
//          brute force, a DP over every library content, can judge them)
//   max    n = 400000; shape by seed % 5: 0 books 1..2000 with k = 1000; 1 the cyclic k + 1 pattern with k = 50000;
//          2 k = 400000 (no eviction ever); 3 k = 1, books 1..3; 4 all books different, k = 200000
// Edge cases:
//   1. n = 1, k = 1
//   2-4. the three official samples (the first one has k = 100)
//   5. ten requests of one book, k = 1: one purchase
//   6. ten different books, k = 3: every request is a purchase
//   7. 1 2 3 4 1 2 3 4 1 2 with k = 3: LRU and FIFO miss every time, Belady 6 times
//   8. 1 2 3 4 1 2 5 1 2 3 4 5 with k = 3 (the page's worked example): 7
//   9. k = n = 12, random books: the answer is the number of distinct books
//  10. 1 2 3 4 5 1 with k = 2: books 2..5 are never requested again (ties in "furthest")
//  11. 1 2 1 2 ... (n = 12) with k = 1: every request is a purchase
//  12. k = 400000 > n = 7
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }
void print(int k, const vector<int>& a) {
    printf("%d %d\n", (int)a.size(), k);
    for (size_t i = 0; i < a.size(); ++i) printf("%d%c", a[i], i + 1 == a.size() ? '\n' : ' ');
}
vector<int> cyclic(int n, int m) {
    vector<int> a(n);
    for (int i = 0; i < n; ++i) a[i] = i % m + 1;
    return a;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(1, {1}); break;
            case 2: print(100, {1, 2, 2, 1}); break;
            case 3: print(1, {1, 2, 2, 1}); break;
            case 4: print(2, {1, 2, 3, 1}); break;
            case 5: print(1, vector<int>(10, 4)); break;
            case 6: print(3, cyclic(10, 10)); break;
            case 7: print(3, cyclic(10, 4)); break;
            case 8: print(3, {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5}); break;
            case 9: {
                vector<int> a(12);
                for (int& x : a) x = rnd(1, 12);
                print(12, a);
                break;
            }
            case 10: print(2, {1, 2, 3, 4, 5, 1}); break;
            case 11: print(1, cyclic(12, 2)); break;
            case 12: print(400000, {3, 1, 3, 7, 2, 7, 1}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int n = 400000, shape = (int)(seed % 5), k;
        vector<int> a(n);
        if (shape == 0) { for (int& x : a) x = rnd(1, 2000); k = 1000; }
        else if (shape == 1) { a = cyclic(n, 50001); k = 50000; }
        else if (shape == 2) { for (int& x : a) x = rnd(1, n); k = 400000; }
        else if (shape == 3) { for (int& x : a) x = rnd(1, 3); k = 1; }
        else { a = cyclic(n, n); k = 200000; }
        print(k, a);
        return 0;
    }
    int n = rnd(1, 10), m = rnd(1, n);
    vector<int> a(n);
    for (int& x : a) x = rnd(1, m);
    print(rnd(1, n + 1), a);
    return 0;
}
