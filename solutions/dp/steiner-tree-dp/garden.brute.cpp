// Brute force for Codeforces 152E: try every set of non-important squares (at most 16 of them); keep the cheapest
// set in which the important squares are connected. Prints the total and that plan.
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    const int C = n * m;
    vector<int> a(C);
    for (int& x : a) scanf("%d", &x);
    vector<char> imp(C, 0);
    int first = -1;
    for (int i = 0; i < k; ++i) {
        int x, y;
        scanf("%d %d", &x, &y);
        imp[(x - 1) * m + y - 1] = 1, first = (x - 1) * m + y - 1;
    }
    vector<int> other;
    for (int v = 0; v < C; ++v)
        if (!imp[v]) other.push_back(v);
    const int R = (int)other.size();
    long long best = LLONG_MAX;
    vector<char> bestIn, in(C);
    for (int mask = 0; mask < 1 << R; ++mask) {
        long long cost = 0;
        for (int v = 0; v < C; ++v) in[v] = imp[v], cost += imp[v] ? a[v] : 0;
        for (int i = 0; i < R; ++i)
            if (mask >> i & 1) in[other[i]] = 1, cost += a[other[i]];
        if (cost >= best) continue;
        vector<char> seen(C, 0);
        vector<int> st = {first};
        seen[first] = 1;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            int r = v / m, c = v % m;
            int nb[4] = {r > 0 ? v - m : -1, r + 1 < n ? v + m : -1, c > 0 ? v - 1 : -1, c + 1 < m ? v + 1 : -1};
            for (int w : nb)
                if (w >= 0 && in[w] && !seen[w]) seen[w] = 1, st.push_back(w);
        }
        bool ok = true;
        for (int v = 0; v < C; ++v) ok = ok && (!imp[v] || seen[v]);
        if (ok) best = cost, bestIn = in;
    }
    printf("%lld\n", best);
    for (int v = 0; v < C; ++v) {
        putchar(bestIn[v] ? 'X' : '.');
        if (v % m == m - 1) putchar('\n');
    }
    return 0;
}
