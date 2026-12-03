// Brute force for Codeforces 613D Kingdom and its Cities: for each plan try every set of
// non-important cities to capture (2^(n-k) sets, n small) and keep the smallest one after which
// no two important cities are connected; -1 when even capturing all of them is not enough.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<pair<int, int>> e(n - 1);
    for (auto &[a, b] : e) scanf("%d %d", &a, &b), --a, --b;
    int q;
    scanf("%d", &q);
    while (q--) {
        int k;
        scanf("%d", &k);
        vector<char> imp(n, 0);
        for (int i = 0; i < k; ++i) {
            int x;
            scanf("%d", &x);
            imp[x - 1] = 1;
        }
        int best = -1;
        for (int cap = 0; cap < (1 << n); ++cap) {
            bool okset = true;
            int cnt = 0;
            for (int v = 0; v < n; ++v)
                if (cap >> v & 1) {
                    if (imp[v]) okset = false;
                    ++cnt;
                }
            if (!okset || (best != -1 && cnt >= best)) continue;
            vector<int> par(n);
            for (int v = 0; v < n; ++v) par[v] = v;
            auto find = [&](int x) {
                while (par[x] != x) x = par[x];
                return x;
            };
            for (auto [a, b] : e)
                if (!(cap >> a & 1) && !(cap >> b & 1)) par[find(a)] = find(b);
            vector<int> seen(n, 0);
            bool ok = true;
            for (int v = 0; v < n; ++v)
                if (imp[v] && seen[find(v)]++) ok = false;
            if (ok) best = cnt;
        }
        printf("%d\n", best);
    }
    return 0;
}
