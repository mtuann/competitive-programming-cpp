// Brute force for CSES Counting Coprime Pairs: gcd of every pair of DISTINCT values, weighted by how often
// each value occurs (cu * cv pairs for u < v, C(cu, 2) for u = v, coprime only when u = 1). O(D^2 log MAX)
// for D distinct values, so inputs with many repeated values (10^5 ones) are still checked exactly.
#include <cstdio>
#include <map>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    map<int, long long> c;
    for (int i = 0; i < n; ++i) {
        int x;
        scanf("%d", &x);
        ++c[x];
    }
    vector<pair<int, long long>> v(c.begin(), c.end());
    long long ans = 0;
    for (size_t i = 0; i < v.size(); ++i) {
        if (v[i].first == 1) ans += v[i].second * (v[i].second - 1) / 2;
        for (size_t j = i + 1; j < v.size(); ++j)
            if (std::gcd(v[i].first, v[j].first) == 1) ans += v[i].second * v[j].second;
    }
    printf("%lld\n", ans);
    return 0;
}
