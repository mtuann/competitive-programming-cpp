// Brute force for UVa 11582 Colossal Fibonacci Numbers!: when a^b <= 10^5, compute a^b exactly and walk the
// Fibonacci numbers mod n that many steps. Otherwise find the period of the pairs (F(i), F(i + 1)) mod n by
// simulation (no formula), reduce a^b modulo it by recursive squaring, and walk again.
#include <cstdio>
#include <iostream>
using namespace std;
typedef unsigned long long u64;

u64 walk(u64 k, u64 n) {  // F(k) mod n by k steps
    u64 a = 0, b = 1 % n;
    for (u64 i = 0; i < k; ++i) {
        u64 c = (a + b) % n;
        a = b, b = c;
    }
    return a;
}

u64 power(u64 a, u64 b, u64 m) {  // a^b mod m, recursive
    if (b == 0) return 1 % m;
    u64 h = power(a, b / 2, m);
    u64 r = (unsigned __int128)h * h % m;
    if (b % 2) r = (unsigned __int128)r * (a % m) % m;
    return r;
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        u64 a, b, n;
        cin >> a >> b >> n;
        // exact a^b if small
        u64 v = 1;
        bool small = true;
        for (u64 i = 0; i < b && small; ++i) {
            if (a == 0) { v = 0; break; }
            if (a == 1) break;
            v *= a;
            if (v > 100000) small = false;
        }
        if (small) {
            printf("%llu\n", walk(v, n));
            continue;
        }
        u64 period = 0, x = 0, y = 1 % n;
        do {
            u64 z = (x + y) % n;
            x = y, y = z, ++period;
        } while (!(x == 0 && y == 1 % n));
        printf("%llu\n", walk(power(a, b, period), n));
    }
    return 0;
}
