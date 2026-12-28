// Template: floor sum, sum_{i=0}^{n-1} floor((a*i + b) / m), by the Euclid-like loop of the AtCoder Library
// Signal: a sum of floor((a*i + b) / m) or of (a*i + b) mod m over i = 0..n-1 with n, m up to 10^9 or more;
//         lattice points under a line segment; how many i have (a*i + b) mod m < c; min of (a*i + b) mod m.
// Assumes: i runs over the half-open range [0, n) (0-based); 0 <= n < 2^32, 1 <= m < 2^32; |a|, |b| <= 10^18 in floor_sum
//          (negative values are shifted by a safe mod); the true answer fits in long long.
//          floor_sum_unsigned needs a, b >= 0 and returns the answer modulo 2^64 (exact when it fits).
// Exposes: floor_sum_unsigned(n, m, a, b), floor_sum(n, m, a, b),
//          mod_sum(n, m, a, b)          = sum_{i<n} (a*i + b) mod m          (unsigned long long, < n * m),
//          count_mod_below(n, m, a, b, c) = #{ i < n : (a*i + b) mod m < c } (0 <= c <= m),
//          min_mod(n, m, a, b)          = min_{i<n} (a*i + b) mod m          (n >= 1; O(log m) recursion),
//          min_mod_bsearch(n, m, a, b)  = the same by binary search on count_mod_below (O(log^2 m));  floor_sums: f, g, h.
// Complexity: O(log min(a, m)) loop rounds per floor_sum, like Euclid's algorithm on (m, a); O(1) memory.
// Main trap: a*n + b and n*(n-1)/2 * q overflow signed 64-bit near 2^32; keep them unsigned (exact modulo 2^64).
//            C++ "/" truncates toward zero, so negative a or b must be shifted first (floor_sum does it).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/floor-sum/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/floor-sum/sumofflooroflinear/

#include <algorithm>
#include <iostream>
#include <utility>

using namespace std;

using ull = unsigned long long;

// sum_{i=0}^{n-1} floor((a*i + b) / m) modulo 2^64, for a, b >= 0.
ull floor_sum_unsigned(ull n, ull m, ull a, ull b) {
    ull ans = 0;
    while (true) {
        if (a >= m) {  // floor((a i + b)/m) = (a/m) i + floor(((a%m) i + b)/m)
            ans += n * (n - 1) / 2 * (a / m);
            a %= m;
        }
        if (b >= m) {  // the constant part b/m in every one of the n terms
            ans += n * (b / m);
            b %= m;
        }
        ull y_max = a * n + b;  // < m (n + 1) <= 2^64 because a, b < m
        if (y_max < m) break;   // every term is 0 now
        // count the same lattice points by rows, read from the far end: n' = y_max / m rows
        n = y_max / m;
        b = y_max % m;
        swap(m, a);
    }
    return ans;
}

long long safe_mod(long long x, long long m) {
    x %= m;
    if (x < 0) x += m;
    return x;
}

// sum_{i=0}^{n-1} floor((a*i + b) / m) for any a, b; the answer must fit in long long.
long long floor_sum(long long n, long long m, long long a, long long b) {
    ull ans = 0;
    if (a < 0) {  // a = a2 - k m with k = (a2 - a) / m: subtract k * (0 + 1 + ... + n-1)
        long long a2 = safe_mod(a, m);
        ans -= ull(n) * ull(n - 1) / 2 * ull((a2 - a) / m);
        a = a2;
    }
    if (b < 0) {
        long long b2 = safe_mod(b, m);
        ans -= ull(n) * ull((b2 - b) / m);
        b = b2;
    }
    return (long long)(ans + floor_sum_unsigned(n, m, a, b));
}

// sum_{i=0}^{n-1} ((a*i + b) mod m): the sum of a*i + b minus m times the floor sum, exact modulo 2^64.
ull mod_sum(long long n, long long m, long long a, long long b) {
    ull a2 = safe_mod(a, m), b2 = safe_mod(b, m);
    ull total = ull(n) * ull(n - 1) / 2 * a2 + ull(n) * b2;
    return total - ull(m) * floor_sum_unsigned(n, m, a2, b2);
}

// #{ i in [0, n) : (a*i + b) mod m < c }, 0 <= c <= m. [r < c] = floor(x/m) - floor((x + m - c)/m) + 1.
long long count_mod_below(long long n, long long m, long long a, long long b, long long c) {
    ull a2 = safe_mod(a, m), b2 = safe_mod(b, m);
    ull r = ull(n) + floor_sum_unsigned(n, m, a2, b2) - floor_sum_unsigned(n, m, a2, b2 + ull(m - c));
    return (long long)r;
}

// min_{i in [0, n)} ((a*i + b) mod m), n >= 1, by counting: the least v with count_mod_below(..., v + 1) > 0.
// O(log^2 m): a binary search over v, two floor sums per probe.
long long min_mod_bsearch(long long n, long long m, long long a, long long b) {
    long long lo = -1, hi = m - 1;  // no residue is <= lo; some residue is <= hi
    while (hi - lo > 1) {
        long long mid = lo + (hi - lo) / 2;
        if (count_mod_below(n, m, a, b, mid + 1) > 0) hi = mid;
        else lo = mid;
    }
    return hi;
}

// The same minimum directly, O(log m): the values form runs between wraps past m. Each run's smallest value
// is again a linear residue, now modulo a (a <= m/2: runs go up) or c = m - a (a > m/2: runs go down).
// Needs 0 <= a, b < m and n >= 1.
long long min_mod_rec(long long n, long long m, long long a, long long b) {
    if (a == 0 || n == 1) return b;
    if (2 * a <= m) {  // runs start at b, then at (b - m j) mod a for the j-th wrap
        long long k = (long long)(((__int128)a * (n - 1) + b) / m);  // wraps inside [0, n)
        if (k == 0) return b;
        return min(b, min_mod_rec(k, a, (a - m % a) % a, ((b - m) % a + a) % a));
    }
    long long c = m - a;  // runs go down by c and end at (b + m j) mod c; the last run ends at i = n - 1
    long long k = (long long)(((__int128)c * (n - 1) + (m - 1 - b)) / m);  // completed runs
    long long last = (long long)(((__int128)a * (n - 1) + b) % m);
    if (k == 0) return last;
    return min(last, min_mod_rec(k, c, m % c, b % c));
}

long long min_mod(long long n, long long m, long long a, long long b) {
    return min_mod_rec(n, m, safe_mod(a, m), safe_mod(b, m));
}

// f = sum F_i, g = sum i * F_i, h = sum F_i^2 over i in [0, n), where F_i = floor((a*i + b) / m), a, b >= 0, m >= 1.
// O(log m). With a, b < m each floor is below n and h < n^3: exact for n, m up to 10^12.
struct FloorSums {
    __int128 f, g, h;
};
FloorSums floor_sums(__int128 n, __int128 m, __int128 a, __int128 b) {
    __int128 p = a / m, q = b / m, s1 = n * (n - 1) / 2, s2 = n * (n - 1) * (2 * n - 1) / 6;
    a %= m, b %= m;
    __int128 y = a * n + b, rows = y / m;
    FloorSums r{0, 0, 0};
    if (rows > 0) {  // swap: row j from the top holds the last F''_j columns (rows > 0 implies a > 0)
        FloorSums t = floor_sums(rows, a, m, y % m);
        r = {t.f, n * t.f - (t.h + t.f) / 2, (2 * rows - 1) * t.f - 2 * t.g};
    }
    return {r.f + p * s1 + q * n, r.g + p * s2 + q * s1,  // reduce: F_i = p i + q + (reduced floor)
            r.h + 2 * p * r.g + 2 * q * r.f + p * p * s2 + 2 * p * q * s1 + q * q * n};
}

int main() {
    // the worked example: floor((4i + 3)/5) for i = 0..5 is 0 1 2 3 3 4
    cout << floor_sum(6, 5, 4, 3) << '\n';         // 13
    cout << mod_sum(6, 5, 4, 3) << '\n';           // 3 2 1 0 4 3 -> 13
    cout << count_mod_below(6, 5, 4, 3, 2) << '\n';  // residues 0 and 1: i = 2, 3 -> 2
    cout << min_mod(6, 5, 4, 3) << '\n';           // 0
    FloorSums s = floor_sums(6, 5, 4, 3);
    cout << (long long)s.f << ' ' << (long long)s.g << ' ' << (long long)s.h << '\n';  // 13 46 39
    return 0;
}
