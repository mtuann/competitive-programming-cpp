// Template: bounded compositions: count x_0 + x_1 + ... + x_{n-1} = S with lo_i <= x_i <= hi_i (ordered slots, identical units).
// Signal: "distribute S identical items into n labelled boxes, box i holds between lo_i and hi_i", dice with a target sum,
//         "no run longer than K", gaps that must be positive or short; plain stars and bars overcounts once a cap exists.
// Assumes: slots 0..n-1 (0-based); every bound is an integer with lo_i <= hi_i; MOD = 1e9+7 is prime;
//          count_uniform needs a Binom table with max_n >= S - n*lo + n - 1; count_bounds_pie needs n - 1 < MOD;
//          count_bounds_dp needs 0 <= lo_i (sums are indexed 0..S).
// Exposes: Binom(max_n).C(a, b)                    C(a, b) mod p from factorial tables (0 when b < 0 or b > a or a < 0)
//          count_uniform(n, S, lo, hi, B)          all slots share [lo, hi]: shift, then PIE over t violated caps, O(min(n, S / (hi - lo + 1)))
//          count_bounds_pie(lo, hi, S)             a cap per slot, huge S allowed: PIE over all 2^n subsets, O(2^n * n)
//          count_bounds_dp(lo, hi, S)              ways[s] for every s in 0..S: slot-by-slot DP with prefix sums, O(n * S)
// Complexity: as listed; the DP uses O(S) memory, count_bounds_pie O(n).
// Main trap: forgetting to subtract the lower bounds first (then the cap shift uses hi + 1 instead of hi - lo + 1),
//            and plain stars and bars without the PIE correction once any slot has a cap.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/bounded-compositions/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/bounded-compositions/numberofdicerolls/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long base, long long exp) {
    base %= MOD;
    if (base < 0) base += MOD;
    long long result = 1;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

struct Binom {
    vector<long long> fact, inv_fact;                   // indexed by the value 0..max_n
    explicit Binom(int max_n) : fact(max_n + 1), inv_fact(max_n + 1) {
        fact[0] = 1;
        for (int i = 1; i <= max_n; ++i) fact[i] = fact[i - 1] * i % MOD;
        inv_fact[max_n] = mod_pow(fact[max_n], MOD - 2);
        for (int i = max_n; i > 0; --i) inv_fact[i - 1] = inv_fact[i] * i % MOD;
    }
    long long C(long long a, long long b) const {
        if (b < 0 || a < 0 || b > a) return 0;
        return fact[a] * inv_fact[b] % MOD * inv_fact[a - b] % MOD;
    }
};

long long count_uniform(long long n, long long S, long long lo, long long hi, const Binom& B) {
    if (n == 0) return S == 0 ? 1 : 0;
    S -= n * lo;                                        // y_i = x_i - lo >= 0
    long long width = hi - lo + 1;                      // y_i <= hi - lo, so a violation means y_i >= width
    if (S < 0) return 0;
    long long answer = 0;
    for (long long t = 0; t <= n && t * width <= S; ++t) {
        long long term = B.C(n, t) * B.C(S - t * width + n - 1, n - 1) % MOD;   // t chosen slots forced over the cap
        answer = (t % 2 == 0) ? (answer + term) % MOD : (answer - term + MOD) % MOD;
    }
    return answer;
}

long long count_bounds_pie(const vector<long long>& lo, const vector<long long>& hi, long long S) {
    int n = (int)lo.size();
    for (long long l : lo) S -= l;                      // shift every lower bound away
    if (S < 0) return 0;
    if (n == 0) return S == 0 ? 1 : 0;
    long long inv_k = 1;                                // 1 / (n - 1)!
    for (int i = 1; i < n; ++i) inv_k = inv_k * i % MOD;
    inv_k = mod_pow(inv_k, MOD - 2);
    long long answer = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        long long rest = S;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) rest -= hi[i] - lo[i] + 1;   // slot i takes at least hi_i - lo_i + 1 after the shift
        if (rest < 0) continue;
        long long term = inv_k;                         // C(rest + n - 1, n - 1) with a huge top, small bottom
        for (int i = 1; i < n; ++i) term = term * ((rest + i) % MOD) % MOD;
        answer = (__builtin_popcount(mask) % 2 == 0) ? (answer + term) % MOD : (answer - term + MOD) % MOD;
    }
    return answer;
}

vector<long long> count_bounds_dp(const vector<int>& lo, const vector<int>& hi, int S) {
    vector<long long> ways(S + 1, 0), pre(S + 2, 0);
    ways[0] = 1;                                        // no slot filled yet: only the sum 0
    for (size_t i = 0; i < lo.size(); ++i) {
        for (int s = 0; s <= S; ++s) pre[s + 1] = (pre[s] + ways[s]) % MOD;   // pre[s] = ways[0] + ... + ways[s - 1]
        for (int s = 0; s <= S; ++s) {
            int a = max(s - hi[i], 0), b = s - lo[i];   // x_i = v leaves s - v for the earlier slots
            ways[s] = b < a ? 0 : (pre[b + 1] - pre[a] + MOD) % MOD;   // window sum ways[a..b]
        }
    }
    return ways;
}

int main() {
    Binom B(100);
    cout << count_uniform(3, 7, 1, 4, B) << '\n';                    // 12: three 4-sided dice with sum 7
    cout << count_uniform(3, 7, 0, 3, B) << '\n';                    // 6: C(9, 2) - 3 C(5, 2)
    cout << count_bounds_pie({0, 0}, {1, 3}, 3) << '\n';              // 2: Devu and Flowers sample 1
    cout << count_bounds_dp({1, 1, 1}, {4, 4, 4}, 7)[7] << '\n';      // 12
    return 0;
}
