// Template: Chinese remainder / congruence merge (general moduli) and one linear congruence
// Signal: several conditions x ≡ a_i (mod m_i) must hold at once (moduli may share factors), or solve a·x ≡ b (mod m).
// Assumes: every modulus m >= 1; residues are any long long (normalised into [0, m) inside);
//   the merged modulus lcm(m_1, ..., m_k) must fit in long long (< 2^63 ≈ 9.2e18); products inside the
//   merge use __int128. No arrays or ranges: the system is a vector of (a, m) pairs in any order.
// Exposes: ext_gcd(a, b, x, y), merge_congruence(a1, m1, a2, m2), crt_system(equations),
//   linear_congruence(a, b, m). Results are {ok, a, m} with 0 <= a < m; ok = false means no solution.
// Complexity: O(log max(m1, m2)) time per merge, O(k log M) for k congruences; O(1) extra memory
//   (the recursion of ext_gcd is at most 91 frames for values below 2^63).
// Main trap: forgetting the gcd-consistency check (a2 - a1) % gcd(m1, m2) before solving modulo m2 / g.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/chinese-remainder/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/chinese-remainder/generalchineseremainder/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct CRTResult {
    bool ok;      // false: the system has no solution
    long long a;  // the solutions are exactly x ≡ a (mod m), 0 <= a < m
    long long m;
};

long long norm_mod(long long x, long long mod) {
    x %= mod;
    if (x < 0) x += mod;
    return x;
}

long long ext_gcd(long long a, long long b, long long& x, long long& y) {
    if (b == 0) {
        x = 1;
        y = 0;
        return a;
    }
    long long x1 = 0, y1 = 0;
    long long g = ext_gcd(b, a % b, x1, y1);
    x = y1;
    y = x1 - (a / b) * y1;
    return g;
}

// x ≡ a1 (mod m1) and x ≡ a2 (mod m2)  ->  x ≡ a (mod lcm(m1, m2)), or ok = false.
CRTResult merge_congruence(long long a1, long long m1, long long a2, long long m2) {
    a1 = norm_mod(a1, m1);
    a2 = norm_mod(a2, m2);
    long long p = 0, q = 0;
    long long g = ext_gcd(m1, m2, p, q);  // m1·p + m2·q = g
    long long diff = a2 - a1;
    if (diff % g != 0) return {false, 0, 0};  // the gcd-consistency check
    long long mod = m2 / g;
    // x = a1 + m1·t with m1·t ≡ diff (mod m2)  <=>  (m1/g)·t ≡ diff/g (mod m2/g); p inverts m1/g.
    long long t = (long long)((__int128)(diff / g) * norm_mod(p, mod) % mod);
    t = norm_mod(t, mod);
    long long lcm = (long long)((__int128)(m1 / g) * m2);
    long long a = (long long)((__int128)a1 + (__int128)m1 * t);  // 0 <= a1 + m1·t < m1·(m2/g) = lcm
    return {true, a, lcm};
}

// Folds the whole system from {x ≡ 0 (mod 1)}; stops at the first inconsistent congruence.
CRTResult crt_system(const vector<pair<long long, long long>>& equations) {
    CRTResult cur{true, 0, 1};
    for (const auto& [a, m] : equations) {
        cur = merge_congruence(cur.a, cur.m, a, m);
        if (!cur.ok) return cur;
    }
    return cur;
}

// a·x ≡ b (mod m): solvable iff g = gcd(a, m) divides b; then x ≡ a (mod m / g) as a CRTResult.
CRTResult linear_congruence(long long a, long long b, long long m) {
    a = norm_mod(a, m);
    b = norm_mod(b, m);
    long long p = 0, q = 0;
    long long g = ext_gcd(a, m, p, q);  // a·p + m·q = g (g = m when a = 0)
    if (b % g != 0) return {false, 0, 0};
    long long mod = m / g;
    long long x = (long long)((__int128)(b / g) * norm_mod(p, mod) % mod);
    return {true, norm_mod(x, mod), mod};
}

int main() {
    // Worked example of the topic page: x ≡ 2 (mod 6), x ≡ 4 (mod 10), x ≡ 5 (mod 7).
    CRTResult ans = crt_system({{2, 6}, {4, 10}, {5, 7}});
    if (ans.ok) {
        cout << ans.a << ' ' << ans.m << '\n';  // 194 210
    } else {
        cout << "no solution\n";
    }
    return 0;
}
