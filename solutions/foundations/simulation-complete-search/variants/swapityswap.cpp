// Problem: Swapity Swap (USACO 2020 February, Bronze, problem 3)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=1013
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/simulation-complete-search/swapityswap/
// Variant: one cycle per position (the O(n^2) method of the official analysis). Simulate one round once on the
// line 0, 1, ..., n-1: after it, position i holds the cow that was at from[i]. After K rounds, position i holds
// the cow that was at from^K[i]; walking i -> from[i] -> from[from[i]] -> ... comes back to i after L <= n steps,
// so only K mod L steps are needed for position i. Positions are 0-based; the 1-based input is converted once.
// O(n^2) time, O(n) memory.
// The USACO judge reads swap.in and writes swap.out; this file uses standard input and output.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    int n;
    long long k;
    int a1, a2, b1, b2;
    cin >> n >> k >> a1 >> a2 >> b1 >> b2;
    --a1, --a2, --b1, --b2;  // 1-based positions -> 0-based indices

    vector<int> from(n);
    iota(from.begin(), from.end(), 0);
    reverse(from.begin() + a1, from.begin() + a2 + 1);  // one round on the positions
    reverse(from.begin() + b1, from.begin() + b2 + 1);

    for (int i = 0; i < n; ++i) {
        int len = 1;  // length of the cycle through i
        for (int j = from[i]; j != i; j = from[j]) ++len;
        int j = i;
        for (long long s = 0; s < k % len; ++s) j = from[j];
        cout << j + 1 << '\n';  // cows are labeled by their starting position, 1-based
    }
    return 0;
}
