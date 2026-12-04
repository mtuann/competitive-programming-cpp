// Problem: Nim Cheater (ICPC Vietnam National 2017, problem H "How to cheat the Game of Nim")
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/nimcheater
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/xor-basis/nimcheater/
// Count tuples 0 <= b_i <= a_i with XOR 0 and b_i = a_i for at least two i, modulo 1e9+7.
// count_xor(c, x) counts 0 <= b_i <= c_i with XOR x, bit by bit from the top: at the highest bit k
// where some b_i first drops below c_i (its bit is 0 where c_i has 1), that b_i is free in bits
// below k, so it can fix the lower bits of the XOR: the count is the product of every variable's
// choices for bits < k, divided by 2^k for the absorbing one. O(61 n) per call.
// Inclusion-exclusion on "unchanged" (b_i = a_i): answer = all - (none unchanged) - (exactly one)
// = F(a) - sum_i F(a_i, others a_j - 1) + (n - 1) F(all a_j - 1). O(61 n^2) in total.

#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;
const int TOP = 60;  // a_i <= 10^18 < 2^60, so bits 0..59 (60 is a spare)

long long inv_pow2[TOP + 1];

long long count_xor(const vector<long long> &c, long long x) {
    long long res = 0;
    for (int k = TOP; k >= 0; --k) {
        long long low = (1LL << k) - 1;
        long long all[2] = {1, 0};  // all[p]: sum of products, parity p of the bits k chosen so far
        long long tight = 1;        // product when nobody drops at bit k
        int tight_par = 0;
        for (long long ci : c) {
            long long stay = ((ci & low) + 1) % MOD;  // choices below k if b_i keeps c_i's bit k
            if (ci >> k & 1) {
                long long drop = (1LL << k) % MOD;   // b_i takes 0 at bit k: bits below k are free
                long long n0 = (all[0] * drop + all[1] * stay) % MOD;
                long long n1 = (all[1] * drop + all[0] * stay) % MOD;
                all[0] = n0, all[1] = n1;
                tight_par ^= 1;
            } else {
                all[0] = all[0] * stay % MOD;
                all[1] = all[1] * stay % MOD;
            }
            tight = tight * stay % MOD;
        }
        int want = (int)(x >> k & 1);
        long long dropped = all[want];
        if (tight_par == want) dropped = (dropped - tight + MOD) % MOD;
        res = (res + dropped * inv_pow2[k]) % MOD;
        if (tight_par != want) return res;  // nobody may stay tight past this bit
    }
    return (res + 1) % MOD;  // b = c exactly, and its XOR is x
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    inv_pow2[0] = 1;
    for (int k = 1; k <= TOP; ++k) inv_pow2[k] = inv_pow2[k - 1] * ((MOD + 1) / 2) % MOD;

    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &v : a) cin >> v;

    vector<long long> dec(a);
    for (auto &v : dec) --v;

    long long ans = count_xor(a, 0);
    for (int i = 0; i < n; ++i) {
        dec[i] = a[i];
        ans = (ans - count_xor(dec, 0) + MOD) % MOD;
        dec[i] = a[i] - 1;
    }
    ans = (ans + (long long)(n - 1) % MOD * count_xor(dec, 0)) % MOD;
    cout << ans << '\n';
    return 0;
}
