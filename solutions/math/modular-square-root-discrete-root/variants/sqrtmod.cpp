// Problem: Sqrt Mod
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/sqrt_mod
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/modular-square-root-discrete-root/sqrtmod/
// T <= 1e5 queries "Y P" with P prime, 2 <= P <= 1e9, 0 <= Y < P; print any X with X^2 = Y (mod P), or -1.
// Approach (variant): Cipolla's algorithm. Find t with w2 = t^2 - Y a non-residue, then
// X = (t + w)^((P + 1) / 2) in F_P[w] with w^2 = w2: pairs u + v w multiplied by
// (u1 + v1 w)(u2 + v2 w) = (u1 u2 + v1 v2 w2) + (u1 v2 + u2 v1) w. O(log P) pair products, whatever P - 1 is.

#include <algorithm>
#include <cstdio>

using namespace std;

long long mul_mod(long long a, long long b, long long p) { return (long long)((__int128)a * b % p); }

long long pow_mod(long long a, long long e, long long p) {
    long long result = 1 % p;
    a %= p;
    while (e > 0) {
        if (e & 1) result = mul_mod(result, a, p);
        a = mul_mod(a, a, p);
        e >>= 1;
    }
    return result;
}

long long sqrt_mod_cipolla(long long a, long long p) {
    a %= p;
    if (a == 0 || p == 2) return a;
    if (pow_mod(a, (p - 1) / 2, p) != 1) return -1;  // Euler's criterion: no root
    long long t = 0, w2 = 0;
    for (t = 1;; ++t) {                               // half of all t work, so about 2 tries
        w2 = ((mul_mod(t, t, p) - a) % p + p) % p;
        if (w2 == 0) return t;                        // t^2 = a already
        if (pow_mod(w2, (p - 1) / 2, p) == p - 1) break;
    }
    // (u, v) = (t + w)^((p + 1) / 2)
    long long ru = 1, rv = 0, bu = t, bv = 1;
    for (long long e = (p + 1) / 2; e > 0; e >>= 1) {
        if (e & 1) {
            long long nu = (mul_mod(ru, bu, p) + mul_mod(mul_mod(rv, bv, p), w2, p)) % p;
            long long nv = (mul_mod(ru, bv, p) + mul_mod(rv, bu, p)) % p;
            ru = nu, rv = nv;
        }
        long long nu = (mul_mod(bu, bu, p) + mul_mod(mul_mod(bv, bv, p), w2, p)) % p;
        long long nv = mul_mod(2 * bu % p, bv, p);
        bu = nu, bv = nv;
    }
    return min(ru, p - ru);                           // rv is 0 here
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long y, p;
        scanf("%lld %lld", &y, &p);
        printf("%lld\n", sqrt_mod_cipolla(y, p));
    }
    return 0;
}
