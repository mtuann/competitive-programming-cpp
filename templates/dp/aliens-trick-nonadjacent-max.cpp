// Template: Aliens trick (Lagrangian relaxation, WQS binary search) for "best value with exactly k picks"
// Signal: the answer f(k) with exactly k picks / segments / operations is concave in k and too slow to compute
//         for one k directly (O(nk) DP), while "every pick costs lambda, any number of picks" is a fast DP.
// Assumes: maximization; f is concave on the feasible k (f(k-1) + f(k+1) <= 2 f(k)); every slope
//          d_k = f(k) - f(k-1) is an integer with lo <= d_k < hi; k is feasible. solve(lambda) returns
//          g(lambda) = max over k of f(k) - lambda * k AND the LARGEST k reaching it (ties: larger count).
// Exposes: Relaxed, better, aliens_max(k, lo, hi, solve);
//          the instance "exactly k pairwise non-adjacent items of an array, maximum sum" (0-based vector):
//          relaxed_nonadjacent(w, lambda), max_exact_k_nonadjacent(w, k) (0 <= k <= ceil(n / 2)).
// Complexity: O(T(solve) * log(hi - lo)); the instance is O(n log(sum |w|)).
// Main trap: breaking ties toward the smaller count while searching the largest lambda with count >= k, and
//            adding back lambda * count instead of lambda * k.
// Demo input: none (w = 3 4 5 5 6 5, k = 2; Red and Blue Lamps sample 1 after its reduction).
// Demo output: "11".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/lagrangian-relaxation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/lagrangian-relaxation/redandbluelamps/

#include <algorithm>
#include <cassert>
#include <cstdlib>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Relaxed {
    __int128 value;   // g(lambda) = max over k of f(k) - lambda * k
    long long count;  // the largest k with f(k) - lambda * k = g(lambda)
};

// larger value first, then larger count: (value, count) pairs compared lexicographically
bool better(const Relaxed& a, const Relaxed& b) {
    if (a.value != b.value) return a.value > b.value;
    return a.count > b.count;
}

// Largest lambda in [lo, hi) with count(lambda) >= k; that lambda is d_k, where k is one of the optima.
template <class Solve>
__int128 aliens_max(long long k, long long lo, long long hi, Solve solve) {
    while (lo + 1 < hi) {  // invariant: count(lo) >= k > count(hi)
        long long mid = lo + (hi - lo) / 2;
        if (solve(mid).count >= k) lo = mid;
        else hi = mid;
    }
    return solve(lo).value + (__int128)lo * k;  // f(k) = g(lambda) + lambda * k, with k, not the count
}

// Every item taken costs lambda; no two taken items are adjacent.
Relaxed relaxed_nonadjacent(const vector<long long>& w, long long lambda) {
    const __int128 NEG = -((__int128)1 << 120);
    Relaxed skip{0, 0}, take{NEG, 0};  // best of the prefix with the last item skipped / taken
    for (long long x : w) {
        Relaxed t{skip.value + x - lambda, skip.count + 1};
        skip = better(skip, take) ? skip : take;
        take = t;
    }
    return better(skip, take) ? skip : take;
}

__int128 max_exact_k_nonadjacent(const vector<long long>& w, long long k) {
    assert(0 <= k && k <= ((long long)w.size() + 1) / 2);
    long long s = 0;
    for (long long x : w) s += llabs(x);
    // every slope lies in [-2s, s]: d_1 = max w <= s, and f lies in [-s, s], so d_k = f(k) - f(k-1) >= -2s
    return aliens_max(k, -2 * s - 1, s + 1, [&](long long lambda) { return relaxed_nonadjacent(w, lambda); });
}

string to_string_i128(__int128 x) {
    if (x == 0) return "0";
    bool neg = x < 0;
    string s;
    for (; x != 0; x /= 10) s.push_back(char('0' + (neg ? -(x % 10) : x % 10)));
    if (neg) s.push_back('-');
    reverse(s.begin(), s.end());
    return s;
}

int main() {
    vector<long long> w = {3, 4, 5, 5, 6, 5};
    cout << to_string_i128(max_exact_k_nonadjacent(w, 2)) << '\n';  // 11
    return 0;
}
