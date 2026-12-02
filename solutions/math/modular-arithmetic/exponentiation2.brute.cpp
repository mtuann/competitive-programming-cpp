// Brute force for CSES 1712 Exponentiation II: a^(b^c) mod 1e9+7 as ((a^b)^b)^... (c times), each power
// by the decimal digits of b with repeated multiplication. No exponent reduction, no Fermat, and
// 0^0 = 1 falls out of "x^0 = 1". O(c * digits) per line, so only for small c (small and edge tests).
#include <iostream>
#include <string>
using namespace std;

const long long MOD = 1000000007LL;

long long times(long long x, long long k) {
    long long r = 1;
    for (long long i = 0; i < k; ++i) r = r * x % MOD;
    return r;
}

long long power(long long x, long long b) {  // x^b, x already reduced
    long long r = 1;
    for (char ch : to_string(b)) r = times(r, 10) * times(x, ch - '0') % MOD;
    return r;
}

int main() {
    int n;
    cin >> n;
    while (n--) {
        long long a, b, c;
        cin >> a >> b >> c;
        long long x = a % MOD;   // a^(b^0) = a^1
        for (long long i = 0; i < c; ++i) x = power(x, b);
        cout << x << '\n';
    }
    return 0;
}
