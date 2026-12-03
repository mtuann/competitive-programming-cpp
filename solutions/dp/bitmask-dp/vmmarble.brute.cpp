// Brute force for VN SPOJ VMMARBLE, straight from the statement: breadth-first search over the
// whole box contents. One move takes up to K marbles (any colors) out of one box and puts them in
// another; the search stops at the first state where no box holds two colors. Works for K = 1 and
// K = 2 alike. Tiny inputs only (a few boxes, colors and marbles).
#include <iostream>
#include <map>
#include <queue>
#include <vector>
using namespace std;

int n, m, K;

bool sorted_state(const vector<int> &s) {
    for (int i = 0; i < n; ++i) {
        int colors = 0;
        for (int j = 0; j < m; ++j) colors += s[i * m + j] > 0;
        if (colors > 1) return false;
    }
    return true;
}

int main() {
    cin >> n >> m >> K;
    vector<int> start(n * m);
    for (int &x : start) cin >> x;
    map<vector<int>, int> dist;
    queue<vector<int>> q;
    dist[start] = 0;
    q.push(start);
    while (!q.empty()) {
        vector<int> s = q.front();
        q.pop();
        int d = dist[s];
        if (sorted_state(s)) {
            cout << d << '\n';
            return 0;
        }
        auto push = [&](const vector<int> &t) {
            if (!dist.count(t)) dist[t] = d + 1, q.push(t);
        };
        for (int from = 0; from < n; ++from)
            for (int to = 0; to < n; ++to) {
                if (from == to) continue;
                // one marble of color a, and (K = 2) optionally one more of color b >= a
                for (int a = 0; a < m; ++a) {
                    if (s[from * m + a] == 0) continue;
                    vector<int> t = s;
                    --t[from * m + a], ++t[to * m + a];
                    push(t);
                    if (K < 2) continue;
                    for (int b = a; b < m; ++b) {
                        if (t[from * m + b] == 0) continue;
                        vector<int> u = t;
                        --u[from * m + b], ++u[to * m + b];
                        push(u);
                    }
                }
            }
    }
    cout << -1 << '\n';  // unreachable: moving everything into keeper boxes always works
}
