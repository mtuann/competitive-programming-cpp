// Brute force for Library Checker Range Kth Smallest: copy a[l..r-1], nth_element, print (0-based input).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<long long> a(n);
    for (auto &x : a) scanf("%lld", &x);
    while (q--) {
        int l, r, k;
        scanf("%d %d %d", &l, &r, &k);
        vector<long long> s(a.begin() + l, a.begin() + r);
        nth_element(s.begin(), s.begin() + k, s.end());
        printf("%lld\n", s[k]);
    }
    return 0;
}
