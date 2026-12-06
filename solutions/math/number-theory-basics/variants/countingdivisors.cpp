// Problem: Counting Divisors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1713
// Topic: divisor-count sieve (harmonic sum)
// Idea (variant): every d <= 1e6 adds 1 to divisor_count[m] for each multiple m of d, so after
// MAX_X/1 + MAX_X/2 + ... + MAX_X/MAX_X = O(MAX_X log MAX_X) steps divisor_count[x] = tau(x); each query is a lookup.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/number-theory-basics/countingdivisors/

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MAX_X = 1'000'000;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    vector<int> divisor_count(MAX_X + 1, 0);
    for (int d = 1; d <= MAX_X; ++d)
        for (int m = d; m <= MAX_X; m += d) ++divisor_count[m];

    int n;
    cin >> n;
    while (n--) {
        int x;
        cin >> x;
        cout << divisor_count[x] << '\n';
    }
    return 0;
}
