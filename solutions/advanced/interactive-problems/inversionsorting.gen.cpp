// Test generator for CSES 3140 Inversion Sorting, an interactive problem: 1 <= n <= 1000.
// It prints a test for inversionsorting.interactor.cpp, not the solution's input: n, then the hidden
// permutation a_1 .. a_n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 1..12, a random permutation (one seed in five: already sorted)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1000; by seed % 3: random, reversed, sorted except one swapped pair
// Edge cases:
//   1. the statement's example: n = 3, a = 3 1 2
//   2. n = 1          3. n = 2, sorted          4. n = 2, a = 2 1
//   5. n = 3, a = 2 1 3 (the first operation already sorts it)
//   6. n = 1000, sorted       7. n = 1000, reversed       8. n = 1000, a = 2 3 ... n 1 (n - 1 reversals)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;

void print(const vector<int> &a) {
    printf("%d\n", (int)a.size());
    for (size_t i = 0; i < a.size(); ++i) printf("%d%c", a[i], i + 1 == a.size() ? '\n' : ' ');
}

vector<int> sorted_perm(int n) {
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    return a;
}

bool edge(int k) {
    vector<int> a;
    switch (k) {
        case 1: a = {3, 1, 2}; break;
        case 2: a = {1}; break;
        case 3: a = {1, 2}; break;
        case 4: a = {2, 1}; break;
        case 5: a = {2, 1, 3}; break;
        case 6: a = sorted_perm(1000); break;
        case 7: a = sorted_perm(1000), reverse(a.begin(), a.end()); break;
        case 8: a = sorted_perm(1000), rotate(a.begin(), a.begin() + 1, a.end()); break;
        default: return false;
    }
    print(a);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> a;
    if (mode == "max") {
        a = sorted_perm(1000);
        int kind = (int)(seed % 3);
        if (kind == 0) shuffle(a.begin(), a.end(), rng);
        if (kind == 1) reverse(a.begin(), a.end());
        if (kind == 2) swap(a[rng() % 1000], a[rng() % 1000]);
        if (kind == 2 && is_sorted(a.begin(), a.end())) swap(a[0], a[999]);
    } else {
        a = sorted_perm(1 + (int)(rng() % 12));
        if (seed % 5) shuffle(a.begin(), a.end(), rng);
    }
    print(a);
    return 0;
}
