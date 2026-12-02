// Brute force for CSES 1095 Exponentiation: a^b mod 1e9+7 by the decimal digits of b
// (r = r^10 * a^digit, each power by repeated multiplication). No binary exponentiation, no Fermat;
// at most 10 * 19 multiplications per decimal digit, so fast enough for every input.
#include <iostream>
#include <string>
using namespace std;

const long long MOD = 1000000007LL;

long long times(long long x, long long k) {  // x^k by k multiplications, k <= 10
    long long r = 1;
    for (long long i = 0; i < k; ++i) r = r * x % MOD;
    return r;
}

int main() {
    int n;
    cin >> n;
    while (n--) {
        long long a, b;
        cin >> a >> b;
        a %= MOD;
        long long r = 1;
        for (char ch : to_string(b)) r = times(r, 10) * times(a, ch - '0') % MOD;
        cout << r << '\n';
    }
    return 0;
}
