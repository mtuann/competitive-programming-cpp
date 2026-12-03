// Brute force for Luogu P3391: the sequence in a vector, std::reverse for each operation. O(n m).
#include <algorithm>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) a[i] = i + 1;
    for (int i = 0; i < m; ++i) {
        int l, r;
        if (scanf("%d %d", &l, &r) != 2) return 0;
        reverse(a.begin() + l - 1, a.begin() + r);
    }
    for (int i = 0; i < n; ++i) printf("%d%c", a[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
