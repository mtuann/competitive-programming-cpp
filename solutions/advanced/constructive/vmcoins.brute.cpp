// Brute force for VNOJ VMCOINS: breadth-first search over whole configurations (sets of N cells),
// trying every coin and every empty cell with >= 2 neighbours after the coin has left; stops at the
// first configuration that is a translate of the target and prints that (shortest) move list.
// Prints -1 if nothing is found within 300000 states. Small inputs only (the kit: N <= 8).
#include <algorithm>
#include <iostream>
#include <map>
#include <queue>
#include <set>
#include <utility>
#include <vector>
using namespace std;
typedef long long ll;
typedef pair<ll, ll> P;
typedef vector<P> State;  // sorted

State normalise(State s) {
    sort(s.begin(), s.end());
    P o = s[0];
    for (auto &p : s) p.first -= o.first, p.second -= o.second;
    return s;
}

int main() {
    int n;
    cin >> n;
    State start(n), target(n);
    for (auto &p : start) cin >> p.first >> p.second;
    for (auto &p : target) cin >> p.first >> p.second;
    sort(start.begin(), start.end());
    State goal = normalise(target);
    map<State, pair<State, pair<P, P>>> parent;
    queue<State> q;
    parent[start] = {start, {{0, 0}, {0, 0}}};
    q.push(start);
    const int DX[4] = {1, -1, 0, 0}, DY[4] = {0, 0, 1, -1};
    while (!q.empty() && parent.size() < 300000) {
        State s = q.front();
        q.pop();
        if (normalise(s) == goal) {
            vector<pair<P, P>> moves;
            while (parent[s].first != s) {
                moves.push_back(parent[s].second);
                s = parent[s].first;
            }
            reverse(moves.begin(), moves.end());
            cout << moves.size() << '\n';
            for (auto [a, b] : moves) cout << a.first << ' ' << a.second << ' ' << b.first << ' ' << b.second << '\n';
            return 0;
        }
        set<P> occ(s.begin(), s.end());
        set<P> cells;  // empty cells next to some coin
        for (P p : s)
            for (int d = 0; d < 4; ++d) {
                P c{p.first + DX[d], p.second + DY[d]};
                if (!occ.count(c)) cells.insert(c);
            }
        for (int i = 0; i < n; ++i)
            for (P c : cells) {
                int nb = 0;
                for (int d = 0; d < 4; ++d) {
                    P x{c.first + DX[d], c.second + DY[d]};
                    nb += x != s[i] && occ.count(x);
                }
                if (nb < 2) continue;
                State t = s;
                t[i] = c;
                sort(t.begin(), t.end());
                if (parent.count(t)) continue;
                parent[t] = {s, {s[i], c}};
                q.push(t);
            }
    }
    cout << -1 << '\n';
    return 0;
}
