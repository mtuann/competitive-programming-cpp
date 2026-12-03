// Brute force for CSES 1099 Stair Game: search the whole position (coins on each stair) with memo; a move
// takes c >= 1 coins from stair k >= 2 to stair k - 1, and a position is winning when some move reaches a
// losing one. Exponential; fine for n <= 4 stairs and at most 8 coins in total.
#include <iostream>
#include <map>
#include <vector>
using namespace std;

map<vector<int>, bool> memo;

bool wins(const vector<int>& p) {  // p[0] = stair 1
    auto it = memo.find(p);
    if (it != memo.end()) return it->second;
    bool w = false;
    for (size_t k = 1; k < p.size() && !w; ++k)
        for (int c = 1; c <= p[k] && !w; ++c) {
            vector<int> q = p;
            q[k] -= c;
            q[k - 1] += c;
            if (!wins(q)) w = true;
        }
    return memo[p] = w;
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<int> p(n);
        for (auto& x : p) cin >> x;
        cout << (wins(p) ? "first" : "second") << '\n';
    }
    return 0;
}
