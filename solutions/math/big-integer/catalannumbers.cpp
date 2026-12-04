// Kattis Catalan Numbers (catalan): q <= 1000 queries x, 1 <= x <= 5000; print the Catalan number C_x exactly
// (C_5000 has 3005 digits). C_0 = 1, C_{n+1} = C_n * 2(2n + 1) / (n + 2): one small multiplication and
// one exact small division per step, all C_0..C_5000 precomputed in about 1.7 * 10^6 limb operations.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/big-integer/
// mul_small, divmod_small and the printing are those of templates/math/big-integer.cpp.
#include <cstdio>
#include <string>
#include <vector>
using namespace std;

using Limbs = vector<int>;
const int BASE = 1000000000;

void trim(Limbs& a) {
    while (!a.empty() && a.back() == 0) a.pop_back();
}

Limbs mul_small(const Limbs& a, long long m) {  // 0 <= m < 2^31
    Limbs c;
    long long carry = 0;
    for (size_t i = 0; i < a.size() || carry; ++i) {
        long long cur = carry + (i < a.size() ? a[i] * m : 0);
        c.push_back(int(cur % BASE));
        carry = cur / BASE;
    }
    trim(c);
    return c;
}

long long divmod_small(Limbs& a, long long m) {  // a := a / m, returns a mod m; 1 <= m < 2^31
    long long rem = 0;
    for (int i = (int)a.size() - 1; i >= 0; --i) {
        long long cur = a[i] + rem * BASE;
        a[i] = int(cur / m);
        rem = cur % m;
    }
    trim(a);
    return rem;
}

int main() {
    const int N = 5000;
    vector<Limbs> cat(N + 1);
    cat[0] = {1};
    for (int n = 0; n < N; ++n) {
        cat[n + 1] = mul_small(cat[n], 2LL * (2 * n + 1));  // multiply first: C_n / (n + 2) is not an integer
        divmod_small(cat[n + 1], n + 2);                     // exact: the remainder is 0
    }
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        int x;
        scanf("%d", &x);
        const Limbs& c = cat[x];
        printf("%d", c.back());
        for (int i = (int)c.size() - 2; i >= 0; --i) printf("%09d", c[i]);
        printf("\n");
    }
    return 0;
}
