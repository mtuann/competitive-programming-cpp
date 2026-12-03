// Brute force for CSES 2133 Dynamic Connectivity: keep the current edge set, and after every event count the
// components from scratch with a fresh DSU over all alive edges. O(k (n + m + k)) time; for the small tests.
#include <iostream>
#include <numeric>
#include <set>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, k;
    cin >> n >> m >> k;
    set<pair<int, int>> alive;
    auto norm = [](int a, int b) { return make_pair(min(a, b), max(a, b)); };
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        alive.insert(norm(a, b));
    }
    auto count = [&]() {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        auto find = [&](int x) {
            while (p[x] != x) x = p[x] = p[p[x]];
            return x;
        };
        int comps = n;
        for (auto [a, b] : alive) {
            int x = find(a), y = find(b);
            if (x != y) p[x] = y, --comps;
        }
        return comps;
    };
    cout << count();
    for (int i = 0; i < k; ++i) {
        int t, a, b;
        cin >> t >> a >> b;
        if (t == 1) alive.insert(norm(a, b));
        else alive.erase(norm(a, b));
        cout << ' ' << count();
    }
    cout << '\n';
    return 0;
}
