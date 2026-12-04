// Problem: Red and Blue Lamps
// Judge: AtCoder ABC218 H
// Source URL: https://atcoder.jp/contests/abc218/tasks/abc218_h
// Topic: Aliens trick (Lagrangian relaxation), exactly k non-adjacent picks on a path
// Idea: with R <= N / 2 (swap the colors otherwise) some optimal coloring has no two adjacent red lamps, and then
//       the reward is the sum over red lamps i of B_i = A_{i-1} + A_i (A_0 = A_N = 0). f(k) = best sum of exactly k
//       non-adjacent B's is concave in k, so binary search an integer penalty lambda per red lamp: the relaxed path
//       DP keeps (value, count), ties broken by the larger count; answer = g(lambda) + lambda * R.
// Complexity: O(N log(sum B)), about 50 passes of an O(N) DP.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Relaxed {
    __int128 value;
    long long count;
};

bool better(const Relaxed& a, const Relaxed& b) {
    if (a.value != b.value) return a.value > b.value;
    return a.count > b.count;
}

Relaxed relaxed_nonadjacent(const vector<long long>& w, long long lambda) {
    const __int128 NEG = -((__int128)1 << 120);
    Relaxed skip{0, 0}, take{NEG, 0};
    for (long long x : w) {
        Relaxed t{skip.value + x - lambda, skip.count + 1};
        skip = better(skip, take) ? skip : take;
        take = t;
    }
    return better(skip, take) ? skip : take;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long r;
    cin >> n >> r;
    r = min(r, n - r);  // the reward is symmetric in the two colors

    vector<long long> a(n + 1, 0);  // a[0] = a[n] = 0
    for (int i = 1; i <= n - 1; ++i) cin >> a[i];
    vector<long long> b(n);
    long long sum = 0;
    for (int i = 1; i <= n; ++i) b[i - 1] = a[i - 1] + a[i], sum += b[i - 1];

    // every slope of f lies in [-2 sum, sum]
    long long lo = -2 * sum - 1, hi = sum + 1;
    while (lo + 1 < hi) {  // largest lambda with count >= r
        long long mid = lo + (hi - lo) / 2;
        if (relaxed_nonadjacent(b, mid).count >= r) lo = mid;
        else hi = mid;
    }
    __int128 ans = relaxed_nonadjacent(b, lo).value + (__int128)lo * r;
    cout << (long long)ans << '\n';  // at most (N - 1) * 10^9 < 2^63
    return 0;
}
