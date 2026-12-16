// Test generator for CSES 3139 Hidden Permutation (interactive): prints a test for
// hiddenpermutation.interactor.cpp, n (1 <= n <= 1000) on the first line, the hidden permutation on the second.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..8, a random permutation (the brute force asks n * (n - 1) questions)
//   edge   edge case number <seed>; exit code 3 after the last one:
//          1. the statement's example 3 1 2  2. n = 1  3. n = 2, 2 1  4. n = 1000 increasing
//          5. n = 1000 decreasing  6. n = 1000 random  7. n = 512 random (a power of two)
//          8. n = 1000, odd values increasing then even values decreasing
//   max    n = 1000, a random permutation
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
vector<int> random_perm(int n) {
    vector<int> a(n);
    iota(a.begin(), a.end(), 1);
    shuffle(a.begin(), a.end(), rng);
    return a;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        vector<int> a;
        switch (seed) {
            case 1: a = {3, 1, 2}; break;
            case 2: a = {1}; break;
            case 3: a = {2, 1}; break;
            case 4: a.resize(1000); iota(a.begin(), a.end(), 1); break;
            case 5: a.resize(1000); iota(a.rbegin(), a.rend(), 1); break;
            case 6: a = random_perm(1000); break;
            case 7: a = random_perm(512); break;
            case 8:
                for (int v = 1; v <= 1000; v += 2) a.push_back(v);
                for (int v = 1000; v >= 2; v -= 2) a.push_back(v);
                break;
            default: return 3;
        }
        print(a);
        return 0;
    }
    print(random_perm(mode == "max" ? 1000 : 1 + (int)(rng() % 8)));
    return 0;
}
