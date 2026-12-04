// Test generator for SPOJ MKTHNUM K-th Number: n <= 10^5 distinct integers with |a| <= 10^9,
// m <= 5000 questions "i j k" with 1 <= i <= j <= n and 1 <= k <= j - i + 1.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..10, distinct values in [-15, 15], m 1..8
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 5000; by seed % 3: random distinct values over [-10^9, 10^9] with random
//          questions; increasing values with whole-array questions; decreasing values with long
//          questions (j - i >= n / 2)
// Edge cases:
//   1. the statement sample
//   2. n = 1
//   3. values -10^9 and 10^9 with k = 1 and k = length
//   4. every question on the whole array, k = 1..n
//   5. increasing values, every (i, j, k) with n = 6 (the answer is a[i + k - 1])
//   6. decreasing values, every (i, j, k) with n = 6 (the answer is a[j - k + 1])
//   7. n = 2: every question
//   8. sixteen values: every single-element question i = j, k = 1 (a leaf path for each value)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Q { int i, j, k; };

void print(const vector<long long> &a, const vector<Q> &qs) {
    string out = to_string(a.size()) + " " + to_string(qs.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 == a.size() ? "\n" : " ");
    for (auto &q : qs) out += to_string(q.i) + " " + to_string(q.j) + " " + to_string(q.k) + "\n";
    fputs(out.c_str(), stdout);
}
vector<long long> distinct(int n, long long lim) {
    set<long long> s;
    while ((int)s.size() < n) s.insert(rnd(-lim, lim));
    vector<long long> a(s.begin(), s.end());
    shuffle(a.begin(), a.end(), rng);
    return a;
}
Q query(int n, int minlen) {
    int len = (int)rnd(minlen, n), i = (int)rnd(1, n - len + 1);
    return {i, i + len - 1, (int)rnd(1, len)};
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 5, 2, 6, 3, 7, 4}, {{2, 5, 3}, {4, 4, 1}, {1, 7, 3}}); break;
        case 2: print({-7}, {{1, 1, 1}}); break;
        case 3:
            print({1000000000, -1000000000, 0, 999999999, -999999999},
                  {{1, 5, 1}, {1, 5, 5}, {1, 2, 1}, {1, 2, 2}, {2, 4, 3}, {3, 3, 1}, {4, 5, 1}});
            break;
        case 4: {
            vector<long long> a = distinct(9, 20);
            vector<Q> qs;
            for (int k = 1; k <= 9; ++k) qs.push_back({1, 9, k});
            print(a, qs);
            break;
        }
        case 5:
        case 6: {
            vector<long long> a = {-5, -2, 0, 3, 8, 13};
            if (c == 6) reverse(a.begin(), a.end());
            vector<Q> qs;
            for (int i = 1; i <= 6; ++i)
                for (int j = i; j <= 6; ++j)
                    for (int k = 1; k <= j - i + 1; ++k) qs.push_back({i, j, k});
            print(a, qs);
            break;
        }
        case 7: print({4, -4}, {{1, 1, 1}, {2, 2, 1}, {1, 2, 1}, {1, 2, 2}}); break;
        case 8: {
            vector<long long> a = distinct(16, 1000000000);
            vector<Q> qs;
            for (int i = 1; i <= 16; ++i) qs.push_back({i, i, 1});
            print(a, qs);
            break;
        }
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Q> qs;
    if (mode == "max") {
        int n = 100000, m = 5000, kind = seed % 3;
        vector<long long> a = distinct(n, 1000000000);
        if (kind == 1) sort(a.begin(), a.end());
        if (kind == 2) sort(a.rbegin(), a.rend());
        for (int t = 0; t < m; ++t)
            qs.push_back(kind == 0 ? query(n, 1) : kind == 1 ? Q{1, n, (int)rnd(1, n)} : query(n, n / 2));
        print(a, qs);
        return 0;
    }
    int n = (int)rnd(1, 10);
    vector<long long> a = distinct(n, 15);
    for (int t = (int)rnd(1, 8); t > 0; --t) qs.push_back(query(n, 1));
    print(a, qs);
    return 0;
}
