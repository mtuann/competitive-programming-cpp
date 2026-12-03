// Brute force for Kattis S-Nim: decide each position by trying every move on the whole position
// (minimax with memo on the sorted heap list), with no Grundy values. Small inputs only.
#include <algorithm>
#include <iostream>
#include <map>
#include <vector>
using namespace std;

vector<int> S;
map<vector<int>, bool> memo;

bool wins(vector<int> h) {  // the player to move wins?
    sort(h.begin(), h.end());
    auto it = memo.find(h);
    if (it != memo.end()) return it->second;
    bool w = false;
    for (size_t i = 0; i < h.size() && !w; ++i)
        for (int s : S)
            if (s <= h[i]) {
                vector<int> g = h;
                g[i] -= s;
                if (!wins(g)) { w = true; break; }
            }
    return memo[h] = w;
}

int main() {
    int k;
    cin >> k;
    S.resize(k);
    for (int& s : S) cin >> s;
    int m;
    cin >> m;
    string out;
    for (int i = 0; i < m; ++i) {
        int l;
        cin >> l;
        vector<int> h(l);
        for (int& x : h) cin >> x;
        out += wins(h) ? 'W' : 'L';
    }
    cout << out << '\n';
    return 0;
}
