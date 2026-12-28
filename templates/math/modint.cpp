// Template: modint: a number type modulo a fixed prime, with + - * / and pow
// Signal: a long computation "modulo 1e9+7" or "modulo 998244353" (DP, matrices, binomials, probabilities p * q^(-1)),
//         where writing % MOD after every step is easy to forget.
// Assumes: MOD is a compile-time constant with 2 <= MOD < 2^31; MOD must be prime for inv() and /, and the divisor must
//          not be 0 modulo MOD (inv() of 0 returns 0, which is not an inverse); pow needs e >= 0, and 0^0 = 1.
// Exposes: Mint<MOD>(x) from any long long, negative too; + - * / with +=, -=, *=, /=, unary -, == and !=; pow(e), inv();
//          member v = the residue in [0, MOD); cout prints v, cin reads any long long.
// Complexity: O(1) for + - *, O(log MOD) for / and inv(), O(log e) for pow; 4 bytes per number.
// Main trap: / costs about 30 to 60 products: in a loop, precompute the inverses or inverse factorials. The product of two
//            plain long long values is computed BEFORE the conversion: write mint(a) * b, not mint(a * b).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/modular-arithmetic/

#include <iostream>

using namespace std;

template <int MOD>
struct Mint {
    int v;  // always in [0, MOD)

    Mint(long long x = 0) {
        x %= MOD;
        v = static_cast<int>(x < 0 ? x + MOD : x);
    }

    Mint &operator+=(Mint o) { v += o.v - MOD; if (v < 0) v += MOD; return *this; }  // no int overflow up to 2^31 - 1
    Mint &operator-=(Mint o) { v -= o.v; if (v < 0) v += MOD; return *this; }
    Mint &operator*=(Mint o) { v = static_cast<int>(1LL * v * o.v % MOD); return *this; }
    Mint &operator/=(Mint o) { return *this *= o.inv(); }
    friend Mint operator+(Mint a, Mint b) { return a += b; }
    friend Mint operator-(Mint a, Mint b) { return a -= b; }
    friend Mint operator*(Mint a, Mint b) { return a *= b; }
    friend Mint operator/(Mint a, Mint b) { return a /= b; }
    Mint operator-() const { return Mint(0) - *this; }
    friend bool operator==(Mint a, Mint b) { return a.v == b.v; }
    friend bool operator!=(Mint a, Mint b) { return a.v != b.v; }

    Mint pow(long long e) const {
        Mint result(1), base(*this);
        for (; e > 0; e >>= 1, base *= base)
            if (e & 1) result *= base;
        return result;
    }
    Mint inv() const { return pow(MOD - 2); }  // Fermat: MOD prime, v != 0

    friend ostream &operator<<(ostream &os, Mint a) { return os << a.v; }
    friend istream &operator>>(istream &is, Mint &a) {
        long long x;
        if (is >> x) a = Mint(x);
        return is;
    }
};

using mint = Mint<1000000007>;  // or Mint<998244353>

int main() {
    mint a = 5, b = -3;
    cout << a + b << ' ' << b << ' ' << a * b << '\n';  // 2 1000000004 999999992
    cout << mint(1) / 2 << ' ' << mint(2).pow(10) << '\n';  // 500000004 1024
    return 0;
}
