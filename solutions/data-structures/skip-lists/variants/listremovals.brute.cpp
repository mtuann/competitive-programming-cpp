// Brute force for CSES List Removals: vector::erase, O(n) per removal.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n);
    for (auto& x : a) scanf("%lld", &x);
    for (int i = 0; i < n; ++i) {
        int p;
        scanf("%d", &p);
        printf("%lld%c", a[p - 1], i + 1 < n ? ' ' : '\n');
        a.erase(a.begin() + (p - 1));
    }
    return 0;
}
