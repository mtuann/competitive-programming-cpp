// CSES 1662 Subarray Divisibility: count the subarrays a[l..r] whose sum is divisible by n.
// Assumes: a[1..n] read directly (1-based), prefix sums P[0] = 0, P[r] = a[1] + ... + a[r].
// Move 1 (reformulate): sum(l..r) = P[r] - P[l-1], so it is divisible by n exactly when
//   P[r] mod n == P[l-1] mod n. A subarray is a pair of prefix indices i < j with equal remainders.
// Move 2 (fix one variable): fix the right index j, count the earlier indices i < j with the same
//   remainder (cnt[] holds the remainders of P[0..j-1]). Every pair is counted once, at its larger index.
// Complexity: O(n) time, O(n) memory. The answer reaches n(n+1)/2 = 2e10 (all zeros): long long.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    vector<long long> cnt(n, 0);  // cnt[r] = how many earlier prefixes have remainder r
    cnt[0] = 1;                   // the empty prefix P[0] = 0
    long long rem = 0;            // P[j] mod n, always in [0, n)
    long long answer = 0;

    for (int j = 1; j <= n; ++j) {
        long long x;
        cin >> x;
        rem = ((rem + x) % n + n) % n;  // C++ % keeps the sign: shift into [0, n)
        answer += cnt[rem];             // pairs (i, j) with i < j and the same remainder
        ++cnt[rem];
    }

    cout << answer << '\n';
    return 0;
}
