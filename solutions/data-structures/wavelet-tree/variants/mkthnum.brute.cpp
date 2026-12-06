// Brute force for SPOJ MKTHNUM K-th Number: copy a[i..j], sort it, print the k-th element.
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    while (m--) {
        int i, j, k;
        scanf("%d %d %d", &i, &j, &k);
        vector<long long> s(a.begin() + i, a.begin() + j + 1);
        sort(s.begin(), s.end());
        printf("%lld\n", s[k - 1]);
    }
    return 0;
}
