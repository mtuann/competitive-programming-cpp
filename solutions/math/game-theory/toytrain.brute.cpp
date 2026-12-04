// Brute force for IOI 2017 Toy Train: plays the game exactly as the statement describes it. The owner of each
// newly entered station chooses its switch (any track, knowing the whole history); once the train enters a station
// whose switch is set, the rest is fixed and the train runs around the cycle from that station back to it.
// Arezou wins when that cycle has a charging station. Search over all choices, no attractors. Small n only
// (the search is exponential: at most the product of the out-degrees per start).
#include <cstdio>
#include <vector>
using namespace std;

int n, m;
vector<int> a, r;
vector<vector<int>> adj;
vector<int> nxt;  // switch of each station, -1 = not set yet

// The train has just entered station x for the first time; does Arezou win?
bool play(int x) {
    bool arezou = a[x] == 1;
    bool any = false, all = true;
    for (int t : adj[x]) {
        nxt[x] = t;
        bool win;
        if (nxt[t] != -1 || t == x) {  // t was visited: the train cycles t -> ... -> x -> t forever
            win = false;
            int y = t;
            do {
                if (r[y]) win = true;
                y = nxt[y];
            } while (y != t);
        } else {
            win = play(t);
        }
        nxt[x] = -1;
        any |= win;
        all &= win;
    }
    return arezou ? any : all;
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 0;
    a.resize(n), r.resize(n), adj.assign(n, {});
    for (int i = 0; i < n; ++i) scanf("%d", &a[i]);
    for (int i = 0; i < n; ++i) scanf("%d", &r[i]);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        adj[u].push_back(v);
    }
    nxt.assign(n, -1);
    for (int s = 0; s < n; ++s) printf(s ? " %d" : "%d", play(s) ? 1 : 0);
    printf("\n");
    return 0;
}
