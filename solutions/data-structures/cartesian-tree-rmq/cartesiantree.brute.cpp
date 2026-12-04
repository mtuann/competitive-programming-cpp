// Brute force for Library Checker Cartesian Tree: the definition, recursively. The minimum of a range is
// the root of that range; the parts to its left and right are its two subtrees. O(n^2) worst case.
#include <cstdio>
#include <vector>
using namespace std;

int n;
vector<int> a, par;

void build(int l, int r, int p) {  // 0-based [l, r], parent p (-1 = root)
    if (l > r) return;
    int m = l;
    for (int i = l + 1; i <= r; ++i)
        if (a[i] < a[m]) m = i;
    par[m] = (p < 0) ? m : p;
    build(l, m - 1, m);
    build(m + 1, r, m);
}

int main() {
    scanf("%d", &n);
    a.assign(n, 0);
    par.assign(n, 0);
    for (int &x : a) scanf("%d", &x);
    build(0, n - 1, -1);
    for (int i = 0; i < n; ++i) printf("%d%c", par[i], i + 1 < n ? ' ' : '\n');
    return 0;
}
