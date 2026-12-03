// Template: k-th permutation in lexicographic order (unrank) and the rank of a permutation
// Signal: "the k-th permutation", "the position of this permutation in lexicographic order",
//         k up to 1e18 while n! is astronomically larger.
// Assumes: ranks are 0-based (rank 0 = 1 2 ... n; the factorial number system), a judge's 1-based k is
//          passed as k - 1; a permutation is a 0-based vector holding the values 1..n.
//          kth_permutation: 1 <= n, 0 <= r < n! and r < 2^63 - 1 (any n: only the last m <= 21 positions move).
//          permutation_rank: n <= 20 (20! - 1 < 2^63).
// Exposes: fact_capped(m), kth_permutation(n, r), permutation_rank(p).
// Complexity: kth_permutation O(n + m^2) time, O(n) memory; permutation_rank O(n^2) time, O(1) extra.
// Main trap: computing 21! or more in long long (it overflows; fact_capped saturates instead),
//            and mixing 0-based and 1-based ranks.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/lexicographic-enumeration/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/lexicographic-enumeration/permutationorder/

#include <climits>
#include <iostream>
#include <vector>

using namespace std;

long long fact_capped(int m) {                    // m!, or LLONG_MAX once m! > LLONG_MAX
    long long f = 1;
    for (int i = 2; i <= m; ++i) {
        if (f > LLONG_MAX / i) return LLONG_MAX;
        f *= i;
    }
    return f;
}

vector<int> kth_permutation(int n, long long r) {
    int m = 1;                                    // only the last m positions move: m! > r
    while (m < n && fact_capped(m) <= r) ++m;
    vector<int> p(n), rest;
    for (int i = 0; i < n - m; ++i) p[i] = i + 1;          // untouched prefix 1, 2, ..., n - m
    for (int v = n - m + 1; v <= n; ++v) rest.push_back(v); // free values, increasing
    for (int i = n - m; i < n; ++i) {
        long long block = fact_capped(n - 1 - i);  // permutations under each choice of p[i]
        int d = (int)(r / block);                  // skip d whole blocks
        r %= block;                                // the rank inside the chosen block
        p[i] = rest[d];
        rest.erase(rest.begin() + d);
    }
    return p;
}

long long permutation_rank(const vector<int>& p) {
    int n = (int)p.size();
    long long r = 0;
    for (int i = 0; i < n; ++i) {
        int smaller = 0;                           // free values below p[i] = blocks skipped
        for (int j = i + 1; j < n; ++j) smaller += p[j] < p[i];
        r += smaller * fact_capped(n - 1 - i);
    }
    return r;
}

int main() {
    for (int x : kth_permutation(4, 14)) cout << x << ' ';   // rank 14 (the 15th): 3 2 1 4
    cout << '\n' << permutation_rank({3, 2, 1, 4}) << '\n';   // 14
    return 0;
}
