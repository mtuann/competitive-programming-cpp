// Stress test for erdos-ginzburg-ziv.cpp:
//  1. every n <= 7 on random inputs (values of any sign, few distinct residues, many equal ones): the answer has n
//     distinct positions and a sum divisible by n, and a brute force over all n-subsets agrees that one exists;
//  2. tightness: n - 1 zeros and n - 1 ones (2n - 2 numbers) have no good n-subset, by brute force, n <= 9;
//  3. every n <= 300 (primes, prime powers, products) on random and structured inputs, checked for validity;
//  4. the composite step needs group sums modulo n, not modulo p: inputs built so that sum / p mod m differs;
//  5. large n: 199999 (prime), 2^18, 180180 (= 2^2 3^2 5 7 11 13), 3 * 66667 (kept small: CI runs this with sanitizers);
//  6. egz_groups (ICPC Vietnam 2019 Central G): n * g values, g - 1 groups divisible by n, total remainder minimal.
#define main template_demo_main
#include "erdos-ginzburg-ziv.cpp"
#undef main

#include <cassert>
#include <chrono>
#include <random>

mt19937_64 rng(20261204);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void check(const vector<long long> &a, long long n, const vector<int> &pick) {
    assert((long long)pick.size() == n);
    vector<char> seen(a.size(), 0);  // not a set: the large cases pick millions of positions
    long long s = 0;
    for (int i : pick) {
        assert(0 <= i && i < (int)a.size() && !seen[i]);
        seen[i] = 1;
        s = (s + egz_mod(a[i], n)) % n;
    }
    assert(s == 0);
}

// is there an n-subset of a with sum divisible by n? (all subsets by bitmask)
bool brute(const vector<long long> &a, long long n) {
    int k = (int)a.size();
    for (int mask = 0; mask < (1 << k); ++mask) {
        if (__builtin_popcount(mask) != n) continue;
        long long s = 0;
        for (int i = 0; i < k; ++i)
            if (mask >> i & 1) s += egz_mod(a[i], n);
        if (s % n == 0) return true;
    }
    return false;
}

vector<long long> random_input(long long n, int shape) {
    vector<long long> a(2 * n - 1);
    for (auto &x : a) {
        if (shape == 0) x = rnd(-1000000000000LL, 1000000000000LL);
        else if (shape == 1) x = rnd(0, 1) + n * rnd(-5, 5);       // two residues: the tight family plus one
        else if (shape == 2) x = rnd(0, min<long long>(n - 1, 3));  // few residues
        else x = 7 + n * rnd(0, 3);                                 // all equal residues
    }
    return a;
}

int main() {
    // 1. small n against the brute force
    for (long long n = 1; n <= 7; ++n)
        for (int it = 0; it < 400; ++it) {
            auto a = random_input(n, it % 4);
            check(a, n, egz(a, n));
            assert(brute(a, n));
        }
    // 2. the bound 2n - 1 is tight
    for (long long n = 2; n <= 9; ++n) {
        vector<long long> a;
        for (int i = 0; i < n - 1; ++i) a.push_back(0), a.push_back(1);
        assert(!brute(a, n));
        a.push_back(rnd(0, n - 1));  // any 2n - 1-th number makes it possible
        assert(brute(a, n));
        check(a, n, egz(a, n));
    }
    // 3. every n up to 300, prime case directly as well
    for (long long n = 1; n <= 300; ++n)
        for (int it = 0; it < 12; ++it) {
            auto a = random_input(n, it % 4);
            check(a, n, egz(a, n));
        }
    for (long long p : {2, 3, 5, 7, 11, 13, 101, 997})
        for (int it = 0; it < 50; ++it) {
            vector<long long> r(2 * p - 1);
            for (auto &x : r) x = rnd(0, it % 2 ? p - 1 : 1);
            check(r, p, egz_prime(r, p));
        }
    // 4. values that agree modulo p but not modulo n (n = 4, 9, 12, 25, 36, 64)
    for (long long n : {4, 9, 12, 25, 36, 64})
        for (int it = 0; it < 200; ++it) {
            vector<long long> a(2 * n - 1);
            for (auto &x : a) x = rnd(0, 1) * (n / 2) + n * rnd(0, 9);
            check(a, n, egz(a, n));
        }
    // 5. large n
    auto t0 = chrono::steady_clock::now();
    for (long long n : {199999LL, 1LL << 18, 180180LL, 3LL * 66667}) {
        for (int shape : {0}) {
            auto a = random_input(n, shape);
            check(a, n, egz(a, n));
        }
        vector<long long> a;  // the tight family plus one number
        for (long long i = 0; i < n - 1; ++i) a.push_back(0), a.push_back(1);
        a.push_back(1);
        check(a, n, egz(a, n));
    }
    double sec = chrono::duration<double>(chrono::steady_clock::now() - t0).count();
    cerr << "large cases: " << sec << " s\n";
    // 6. egz_groups: g groups of n, the first g - 1 divisible by n
    for (int it = 0; it < 300; ++it) {
        long long n = rnd(1, 40);
        int g = (int)rnd(1, 8);
        vector<long long> a(n * g);
        for (auto &x : a) x = it % 3 ? rnd(1, 1000000000) : rnd(0, 1);
        vector<int> group = egz_groups(a, n, g);
        vector<long long> cnt(g, 0), sum(g, 0);
        long long total = 0;
        for (size_t i = 0; i < a.size(); ++i) {
            assert(0 <= group[i] && group[i] < g);
            ++cnt[group[i]], sum[group[i]] = (sum[group[i]] + a[i]) % n, total = (total + a[i]) % n;
        }
        long long cost = 0;
        for (int k = 0; k < g; ++k) {
            assert(cnt[k] == n);
            if (k + 1 < g) assert(sum[k] == 0);
            cost += sum[k];
        }
        assert(cost == total);  // the lower bound sum(a) mod n is reached
    }
    cout << "erdos-ginzburg-ziv: all tests passed\n";
}
