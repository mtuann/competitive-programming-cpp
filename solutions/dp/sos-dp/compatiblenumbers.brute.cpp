// Brute force for Codeforces 165E Compatible Numbers: for each a_i scan the whole array for some
// a_j with a_i & a_j = 0 (O(n^2)); prints the first one found, or -1.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n);
    for (int &x : a) scanf("%d", &x);
    for (int i = 0; i < n; ++i) {
        int ans = -1;
        for (int j = 0; j < n && ans == -1; ++j)
            if ((a[i] & a[j]) == 0) ans = a[j];
        printf("%d%c", ans, i + 1 == n ? '\n' : ' ');
    }
    return 0;
}
