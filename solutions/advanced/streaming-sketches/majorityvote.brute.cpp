// Brute force for P2397: store everything, sort, and print the value whose count exceeds n/2 (exits 1 if none,
// which also checks the generator's guarantee).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n);
    for (auto& x : a) scanf("%lld", &x);
    sort(a.begin(), a.end());
    for (int i = 0, j; i < n; i = j) {
        for (j = i; j < n && a[j] == a[i]; ++j) {}
        if (2LL * (j - i) > n) {
            printf("%lld\n", a[i]);
            return 0;
        }
    }
    return 1;
}
