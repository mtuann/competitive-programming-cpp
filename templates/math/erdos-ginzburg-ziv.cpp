// Template: Erdos-Ginzburg-Ziv: among any 2n - 1 integers, choose n whose sum is divisible by n (constructive)
// Signal: "2n - 1 numbers, pick exactly n with sum divisible by n", "split n * g items into g groups of n so that
//         the remainders of the group sums modulo n are as small as possible" (ICPC Vietnam 2019 Central G),
//         "assign boxes to classes of size s so that each class total is divisible by s" (Codeforces 1798F).
// Assumes: n >= 1; a has exactly 2n - 1 values (any sign, |a_i| <= 10^18); positions are 0-based.
// Exposes: egz(a, n)           -> n distinct positions of a whose values sum to a multiple of n;
//          egz_prime(r, p)     -> the same for a prime p, with r[i] already in [0, p);
//          egz_groups(a, n, g) -> for |a| = n * g, a group id 0..g-1 for every position, n positions per group,
//                                 groups 0..g-2 have sums divisible by n (so the total of the group remainders is
//                                 sum(a) mod n, the least possible).
// Complexity: prime p: sort + p - 1 rounds of a binary search, O(p log p); composite n = p * m: 2m - 1 prime
//             rounds of size p, then the same problem of size m, O(n log n) in all, plus O(sqrt n) to factor n;
//             O(n) memory. egz_groups: g - 1 calls, O(n g log n).
// Main trap: the group sums of the composite step must be kept modulo n, not modulo p: the next level needs
//            (group sum / p) mod m, and that is fixed only by the group sum modulo p * m.
//            The prime step needs p prime: with n = 4, the difference 2 does not walk through all residues.
// Demo input: "n" then 2n - 1 integers.
// Demo output: n positions (1-based, increasing) whose values sum to a multiple of n.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/extremal-and-pigeonhole/#erdősginzburgziv-exactly-n-numbers

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

long long egz_mod(long long x, long long m) { return (x % m + m) % m; }

long long egz_pow(long long b, long long e, long long m) {
    long long r = 1 % m;
    for (b %= m; e > 0; e >>= 1, b = b * b % m)
        if (e & 1) r = r * b % m;
    return r;
}

// p prime, r.size() == 2p - 1, every r[i] in [0, p). Returns p positions with sum of r divisible by p.
vector<int> egz_prime(const vector<long long> &r, long long p) {
    int P = (int)p;
    vector<int> s(2 * P - 1);
    for (int i = 0; i < 2 * P - 1; ++i) s[i] = i;
    sort(s.begin(), s.end(), [&](int x, int y) { return r[x] < r[y]; });
    // p equal residues: sorted, they sit at s[i..i+p-1] with r[s[i]] == r[s[i+p-1]]
    for (int i = 0; i + P - 1 < 2 * P - 1; ++i)
        if (r[s[i]] == r[s[i + P - 1]]) return vector<int>(s.begin() + i, s.begin() + i + P);
    // otherwise pair x_k = s[k] with y_k = s[k+p-1] (k < p-1, different residues); s[2p-2] is always taken.
    // Taking x_k everywhere gives `base`; switching pair k to y_k adds d_k = r[y_k] - r[x_k] != 0 (mod p).
    // T = residues reached by switching some pairs; grow T by exactly one residue per pair.
    long long base = r[s[2 * P - 2]];
    for (int k = 0; k < P - 1; ++k) base += r[s[k]];
    long long target = egz_mod(-base, p);
    vector<char> in(P, 0);
    vector<pair<int, long long>> par(P, {-1, 0});  // residue -> (pair that added it, residue it came from)
    in[0] = 1;
    long long miss = 1;  // smallest residue not in T (T only grows, so it only moves right)
    for (int k = 0; k < P - 1 && !in[target]; ++k) {
        long long d = egz_mod(r[s[k + P - 1]] - r[s[k]], p);
        while (in[miss]) ++miss;
        // on the walk 0, d, 2d, ..., j*d = miss: position 0 is in T, position j is not; find a step in -> out
        long long j = miss * egz_pow(d, p - 2, p) % p, lo = 0, hi = j;
        while (hi - lo > 1) {
            long long mid = (lo + hi) / 2;
            (in[mid * d % p] ? lo : hi) = mid;
        }
        long long t = lo * d % p, u = hi * d % p;  // t in T, u = t + d not in T
        in[u] = 1, par[u] = {k, t};
    }
    vector<char> sw(P, 0);
    for (long long t = target; t != 0; t = par[t].second) sw[par[t].first] = 1;  // pair ids strictly drop
    vector<int> res{s[2 * P - 2]};
    for (int k = 0; k < P - 1; ++k) res.push_back(sw[k] ? s[k + P - 1] : s[k]);
    return res;
}

// a.size() == 2n - 1. Returns n distinct positions whose values sum to a multiple of n.
vector<int> egz(const vector<long long> &a, long long n) {
    if (n == 1) return {0};
    long long p = 2;
    while (p * p <= n && n % p) ++p;
    if (n % p) p = n;  // n is prime
    long long m = n / p;
    vector<long long> v(a.size());
    for (size_t i = 0; i < a.size(); ++i) v[i] = egz_mod(a[i], n);
    if (m == 1) return egz_prime(v, p);
    // 2m - 1 disjoint groups of p positions, each with sum divisible by p, from a window of 2p - 1 positions
    vector<vector<int>> groups;
    vector<long long> gval;  // (group sum mod n) / p, a residue modulo m
    vector<int> window;
    size_t next = 0;
    for (long long g = 0; g < 2 * m - 1; ++g) {
        while ((long long)window.size() < 2 * p - 1) window.push_back((int)next++);
        vector<long long> r(window.size());
        for (size_t i = 0; i < window.size(); ++i) r[i] = v[window[i]] % p;
        vector<int> pick = egz_prime(r, p);
        vector<char> used(window.size(), 0);
        vector<int> grp, rest;
        long long sum = 0;
        for (int i : pick) used[i] = 1, grp.push_back(window[i]), sum = (sum + v[window[i]]) % n;
        for (size_t i = 0; i < window.size(); ++i)
            if (!used[i]) rest.push_back(window[i]);
        groups.push_back(grp), gval.push_back(sum / p);  // sum is a multiple of p in [0, n)
        window = rest;
    }
    vector<int> res;
    for (int g : egz(gval, m)) res.insert(res.end(), groups[g].begin(), groups[g].end());
    return res;
}

// |a| = n * g. group[i] in 0..g-1, n positions per group; groups 0..g-2 have sums divisible by n.
vector<int> egz_groups(const vector<long long> &a, long long n, int g) {
    vector<int> group(a.size(), g - 1), window;  // window: the n - 1 left over, topped up from a[next..]
    size_t next = 0;
    for (int k = 0; k + 1 < g; ++k) {  // n * (g - k) >= 2n - 1 positions are still free
        while ((long long)window.size() < 2 * n - 1) window.push_back((int)next++);
        vector<long long> b(window.size());
        for (size_t i = 0; i < window.size(); ++i) b[i] = a[window[i]];
        vector<char> taken(window.size(), 0);
        for (int i : egz(b, n)) taken[i] = 1, group[window[i]] = k;
        vector<int> rest;  // O(n) per round, not O(|a|): g rounds stay O(n g) outside egz
        for (size_t i = 0; i < window.size(); ++i)
            if (!taken[i]) rest.push_back(window[i]);
        window = rest;
    }
    return group;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long n;
    if (!(cin >> n)) return 0;
    vector<long long> a(2 * n - 1);
    for (auto &x : a) cin >> x;
    vector<int> pick = egz(a, n);
    sort(pick.begin(), pick.end());
    for (size_t i = 0; i < pick.size(); ++i) cout << pick[i] + 1 << (i + 1 < pick.size() ? ' ' : '\n');
    return 0;
}
