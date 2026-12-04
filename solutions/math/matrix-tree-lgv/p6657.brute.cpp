// Brute force for Luogu P6657: list every path of every piece (small n) and count tuples of pairwise disjoint paths.
#include <cstdio>
#include <vector>

using namespace std;

int n;
vector<vector<long long>> paths;  // per piece: cell bitmasks of its paths (n <= 7, so n * n <= 49 bits)

void walk(int x, int y, int bx, long long mask, vector<long long> &out) {
    mask |= 1LL << ((x - 1) * n + (y - 1));
    if (y == n && x == bx) out.push_back(mask);
    if (x < bx) walk(x + 1, y, bx, mask, out);
    if (y < n) walk(x, y + 1, bx, mask, out);
}

long long cnt;
void rec(size_t i, long long used) {
    if (i == paths.size()) {
        ++cnt;
        return;
    }
    for (long long p : paths[i])
        if (!(p & used)) rec(i + 1, used | p);
}

int main() {
    int T;
    if (scanf("%d", &T) != 1) return 0;
    while (T--) {
        int m;
        scanf("%d %d", &n, &m);
        paths.assign(m, {});
        for (int i = 0; i < m; ++i) {
            int a, b;
            scanf("%d %d", &a, &b);
            if (a <= b) walk(a, 1, b, 0, paths[i]);
        }
        cnt = 0;
        rec(0, 0);
        printf("%lld\n", cnt % 998244353LL);
    }
    return 0;
}
