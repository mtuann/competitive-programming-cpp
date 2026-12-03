// Template: Burnside's lemma (count objects up to symmetry) and its necklace / bracelet closed forms.
// Signal: "two configurations are the same if one can be rotated (or flipped) into the other",
//         necklace, bracelet, ring, grid up to rotation; count the distinct ones modulo a prime.
// Assumes: positions 0..n-1 (0-based); a symmetry is a permutation p of 0..n-1 (position i goes to p[i]);
//          rotation by r sends i to (i + r) mod n; colours are anonymous (any of m per position);
//          MOD = 1e9+7 is prime and the group size (n, or 2n for bracelets) is not a multiple of MOD.
// Exposes: cycle_count(p)                  number of cycles of a permutation
//          burnside_orbits(group, m)       (1/|G|) * sum over g of m^cycles(g), for a group listed explicitly
//          count_necklaces(n, m)           rotations only, one gcd per rotation: O(n log n)
//          count_necklaces_divisors(n, m)  the same, grouped by d | n with Euler's phi: O(sqrt(n) + d(n) log n)
//          count_bracelets(n, m)           rotations and reflections (dihedral group, 2n symmetries)
// Complexity: as listed; O(1) extra memory except burnside_orbits (O(n) for the visited marks).
// Main trap: a set of symmetries that is not a group (the average then means nothing), the cycle count
//            n / gcd instead of gcd, and dividing by |G| without a modular inverse.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/burnside-polya/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/burnside-polya/countingnecklaces/

#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long base, long long exp) {
    base %= MOD;
    long long result = 1;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

long long mod_inv(long long x) { return mod_pow(x % MOD, MOD - 2); }   // MOD prime, x % MOD != 0

int cycle_count(const vector<int>& p) {
    int n = (int)p.size(), cycles = 0;
    vector<char> seen(n, 0);
    for (int start = 0; start < n; ++start) {
        if (seen[start]) continue;
        ++cycles;                                       // a new cycle starts here
        for (int v = start; !seen[v]; v = p[v]) seen[v] = 1;
    }
    return cycles;
}

long long burnside_orbits(const vector<vector<int>>& group, long long m) {
    long long sum = 0;
    for (const vector<int>& g : group) {
        int c = cycle_count(g);                         // a fixed colouring is constant on each cycle
        sum = (sum + mod_pow(m, c)) % MOD;              // fix(g) = m^c
    }
    return sum * mod_inv((long long)group.size()) % MOD;   // average over the group
}

long long count_necklaces(long long n, long long m) {
    long long sum = 0;
    for (long long r = 0; r < n; ++r) {
        sum += mod_pow(m, gcd(n, r));                   // rotation by r has gcd(n, r) cycles (gcd(n, 0) = n)
        if (sum >= MOD) sum -= MOD;
    }
    return sum * mod_inv(n) % MOD;
}

long long count_necklaces_divisors(long long n, long long m) {
    vector<long long> primes;                           // distinct primes of n, for phi(d)
    long long rest = n;
    for (long long p = 2; p * p <= rest; ++p)
        if (rest % p == 0) {
            primes.push_back(p);
            while (rest % p == 0) rest /= p;
        }
    if (rest > 1) primes.push_back(rest);
    auto phi = [&](long long d) {
        long long res = d;
        for (long long p : primes)
            if (d % p == 0) res = res / p * (p - 1);
        return res;
    };
    long long sum = 0;
    for (long long d = 1; d * d <= n; ++d) {
        if (n % d) continue;
        sum = (sum + phi(d) % MOD * mod_pow(m, n / d)) % MOD;          // phi(d) rotations have n/d cycles
        long long e = n / d;
        if (e != d) sum = (sum + phi(e) % MOD * mod_pow(m, n / e)) % MOD;
    }
    return sum * mod_inv(n) % MOD;
}

long long count_bracelets(long long n, long long m) {
    long long rotations = count_necklaces_divisors(n, m) * (n % MOD) % MOD;   // sum of fix over rotations
    long long reflections;
    if (n % 2 == 1) reflections = n % MOD * mod_pow(m, (n + 1) / 2) % MOD;  // axis through one bead
    else reflections = (n / 2) % MOD * ((mod_pow(m, n / 2 + 1) + mod_pow(m, n / 2)) % MOD) % MOD;
    return (rotations + reflections) % MOD * mod_inv(2 * n) % MOD;
}

int main() {
    cout << count_necklaces(4, 3) << '\n';             // 24 (the CSES sample)
    cout << count_necklaces(6, 2) << '\n';             // 14 (the page's worked example)
    cout << count_necklaces_divisors(6, 2) << '\n';    // 14
    cout << count_bracelets(6, 2) << '\n';             // 13
    vector<vector<int>> rot4 = {{0, 1, 2, 3}, {1, 2, 3, 0}, {2, 3, 0, 1}, {3, 0, 1, 2}};
    cout << burnside_orbits(rot4, 2) << '\n';          // 6
    return 0;
}
