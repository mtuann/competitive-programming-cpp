// Brute force for Binomial Coefficient: Pascal's triangle modulo m up to the largest n (n <= 2000).
#include <cstdio>
#include <vector>
using namespace std;
int main() {
    int t;
    long long m;
    if (scanf("%d %lld", &t, &m) != 2) return 0;
    vector<long long> ns(t), ks(t);
    long long mx = 0;
    for (int i = 0; i < t; ++i) scanf("%lld %lld", &ns[i], &ks[i]), mx = mx > ns[i] ? mx : ns[i];
    vector<vector<long long>> c(mx + 1);
    for (long long n = 0; n <= mx; ++n) {
        c[n].assign(n + 1, 1 % m);
        for (long long k = 1; k < n; ++k) c[n][k] = (c[n - 1][k - 1] + c[n - 1][k]) % m;
    }
    for (int i = 0; i < t; ++i) printf("%lld\n", c[ns[i]][ks[i]]);
}
