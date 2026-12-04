// Template: Montgomery multiplication (64-bit odd modulus) and Barrett reduction (32-bit modulus read at run time)
// Signal: millions of products modulo a 64-bit number (Miller-Rabin, Pollard-Rho, 61-bit hashing), where
//         __int128 % m is the bottleneck; or a modulus read from input in a hot loop (the compiler cannot
//         turn a % m into multiplications when m is not a constant).
// Assumes: Montgomery64: m odd, 1 <= m < 2^63; values live in Montgomery form x * 2^64 mod m, in [0, m).
//          Barrett32: 1 <= m < 2^31, mul factors in [0, m); reduce(z) needs z < 2^62 and m >= 2 (im wraps to 0 at m = 1).
//          GCC/Clang unsigned __int128; no arrays or ranges.
// Exposes: Montgomery64 mg(m): mg.to(a), mg.from(x), mg.mul(x, y), mg.pow(a, e) (plain in, plain out);
//          Barrett32 br(m): br.mul(a, b), br.reduce(z) for z < 2^62.
// Complexity: O(1) per product, no 128-bit division; pow is O(log e) products. O(1) memory.
// Main trap: mixing Montgomery form and plain numbers (mul(x, y) of two plain numbers returns x * y / 2^64 mod m),
//            or an even modulus (2^64 has no inverse modulo an even m).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/modular-arithmetic/

#include <iostream>

using namespace std;
using u32 = unsigned int;
using u64 = unsigned long long;
using u128 = unsigned __int128;

struct Montgomery64 {
    u64 m;      // the odd modulus
    u64 m_neg;  // -m^(-1) mod 2^64
    u64 r2;     // 2^128 mod m, to enter Montgomery form

    explicit Montgomery64(u64 mod) : m(mod) {
        u64 inv = m;                                  // m * m = 1 mod 8: 3 correct bits
        for (int i = 0; i < 5; ++i) inv *= 2 - m * inv;  // Newton: 6, 12, 24, 48, 96 bits
        m_neg = 0 - inv;
        r2 = (u64)((0 - (u128)m) % m);                // (2^128 - m) mod m = 2^128 mod m
    }
    // T * 2^(-64) mod m for T < m * 2^64.
    u64 reduce(u128 t) const {
        u64 q = (u64)t * m_neg;                       // q * m = -t mod 2^64
        u64 r = (u64)((t + (u128)q * m) >> 64);       // exact division by 2^64; r < 2m
        return r >= m ? r - m : r;
    }
    u64 to(u64 a) const { return reduce((u128)(a % m) * r2); }   // a * 2^64 mod m
    u64 from(u64 x) const { return reduce(x); }                   // x * 2^(-64) mod m
    u64 mul(u64 x, u64 y) const { return reduce((u128)x * y); }   // both in Montgomery form
    u64 pow(u64 a, u64 e) const {                                 // plain a, plain result a^e mod m
        u64 base = to(a), result = to(1);
        while (e > 0) {
            if (e & 1) result = mul(result, base);
            base = mul(base, base);
            e >>= 1;
        }
        return from(result);
    }
};

struct Barrett32 {
    u32 m;
    u64 im;  // floor((2^64 - 1) / m) + 1 = ceil(2^64 / m) unless m is a power of 2; wraps to 0 at m = 1

    explicit Barrett32(u32 mod) : m(mod), im((u64)(-1) / mod + 1) {}
    // z mod m for 0 <= z < 2^62, m >= 2: the estimate x = floor(z * im / 2^64) is floor(z / m) or one more.
    u32 reduce(u64 z) const {
        u64 x = (u64)(((u128)z * im) >> 64);
        u64 y = x * m;
        return (u32)(z - y + (z < y ? m : 0));
    }
    u32 mul(u32 a, u32 b) const { return reduce((u64)a * b); }
};

int main() {
    Montgomery64 mg(1000000007);
    cout << mg.pow(3, 13) % 17 << ' ' << mg.pow(2, 1000000006) << '\n';   // 3^13 mod 1e9+7 = 1594323 -> mod 17 = 12; Fermat: 1
    Barrett32 br(998244353);
    cout << br.mul(998244352, 998244352) << '\n';                          // (-1)^2 = 1
    return 0;
}
