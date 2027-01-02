// Problem: 1019D - Large Triangle
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1019/D
// Topic: geometry, direction sweep with O(n) memory (only the pairs that are neighbors now)
// Idea: the next swap always happens between two neighbors of the current order. So do not store all pairs: keep one
//       candidate per position k, the pair (ord[k], ord[k + 1]) if it has not swapped yet, in a tournament tree whose
//       root is the candidate with the smallest direction. A swap at k changes the candidates k - 1, k, k + 1 only.
// Limits: 3 <= n <= 2000, |x|, |y| <= 1e9, 1 <= S <= 2e18, no three points collinear; 3 s, 256 MB.
//         O(n^2 log n) time, O(n) memory.

#include <algorithm>
#include <cstdio>
#include <numeric>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
};
Pt operator-(const Pt &a, const Pt &b) { return {a.x - b.x, a.y - b.y}; }
ll cross(const Pt &u, const Pt &v) { return u.x * v.y - u.y * v.x; }

int main() {
    int n;
    ll s;
    if (scanf("%d %lld", &n, &s) != 2) return 0;
    vector<Pt> p(n);
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);
    const ll need = 2 * s;
    sort(p.begin(), p.end(), [](const Pt &a, const Pt &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<int> ord(n);
    iota(ord.begin(), ord.end(), 0);

    auto alive = [&](int k) { return k >= 0 && k + 1 < n && ord[k] < ord[k + 1]; };  // not swapped yet
    auto better = [&](int a, int b) {  // the position (a or b) whose pair comes first in the order of the events
        if (!alive(b)) return a;
        if (!alive(a)) return b;
        ll c = cross(p[ord[a + 1]] - p[ord[a]], p[ord[b + 1]] - p[ord[b]]);
        if (c != 0) return c > 0 ? a : b;
        return ord[a] < ord[b] || (ord[a] == ord[b] && ord[a + 1] < ord[b + 1]) ? a : b;
    };
    vector<int> win(2 * n);  // leaves n..2n-1 = positions 0..n-1 (the last one is never alive)
    for (int k = 0; k < n; ++k) win[n + k] = k;
    for (int v = n - 1; v >= 1; --v) win[v] = better(win[2 * v], win[2 * v + 1]);
    auto refresh = [&](int k) {
        if (k < 0 || k >= n) return;
        for (int v = (n + k) / 2; v >= 1; v /= 2) win[v] = better(win[2 * v], win[2 * v + 1]);
    };

    while (alive(win[1])) {
        int k = win[1];
        Pt a = p[ord[k]], d = p[ord[k + 1]] - a;
        for (ll want : {need, -need}) {
            auto it = partition_point(ord.begin(), ord.end(), [&](int q) { return cross(d, p[q] - a) < want; });
            if (it != ord.end() && cross(d, p[*it] - a) == want) {
                puts("Yes");
                for (int q : {ord[k], ord[k + 1], *it}) printf("%lld %lld\n", p[q].x, p[q].y);
                return 0;
            }
        }
        swap(ord[k], ord[k + 1]);
        refresh(k - 1), refresh(k), refresh(k + 1);
    }
    puts("No");
    return 0;
}
