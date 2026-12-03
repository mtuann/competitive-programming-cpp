// Brute force for CSES 1098 Nim Game II: search the whole position (the sorted vector of heaps) with memo;
// a position is winning when some move (1, 2 or 3 sticks from one heap) reaches a losing one.
// Exponential in the number of heaps; fine for n <= 3 heaps of at most 9 sticks.
#include <algorithm>
#include <iostream>
#include <map>
#include <vector>
using namespace std;

map<vector<long long>, bool> memo;

bool wins(vector<long long> h) {
    sort(h.begin(), h.end());
    auto it = memo.find(h);
    if (it != memo.end()) return it->second;
    bool w = false;
    for (size_t i = 0; i < h.size() && !w; ++i)
        for (int r = 1; r <= 3 && r <= h[i] && !w; ++r) {
            vector<long long> g = h;
            g[i] -= r;
            if (!wins(g)) w = true;
        }
    return memo[h] = w;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<long long> h(n);
        for (auto& x : h) cin >> x;
        cout << (wins(h) ? "first" : "second") << '\n';
    }
    return 0;
}
