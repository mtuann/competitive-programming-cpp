// Problem: Toy Train (IOI 2017, day 1)
// Judge: oj.uz
// Source URL: https://oj.uz/problem/view/IOI17_train
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/toytrain/
// Idea: a switch is set once, so the train ends on a cycle; Arezou wins when that cycle has a charging station,
//       i.e. when she can visit a charging station infinitely often (a Buchi game). Stations 0..n-1 as in the
//       task. Repeat on the stations still alive:
//         A = Attr_Arezou(charging stations alive)   (Arezou station: one track in; Borzou station: all tracks in)
//         if A = alive: Arezou wins from every alive station, stop;
//         else remove Attr_Borzou(alive \ A): from there Borzou keeps the train away from charging forever.
//       Each attractor is a BFS on the reversed graph with a counter of tracks still leading out:
//       O(n + m) per round, at most n rounds, O(n (n + m)) = 1.25 * 10^8 simple steps at n = 5000, m = 20000.
//
// What you submit is who_wins() (with #include "train.h"); the main() below is the official sample grader's
// format: "n m", the line a[0..n-1] (1 = Arezou), the line r[0..n-1] (1 = charging), then m lines "u v";
// it prints w[0..n-1] on one line.

#include <cstdio>
#include <queue>
#include <vector>

using namespace std;

static vector<char> attractor(const vector<vector<int>>& radj, const vector<int>& owner, int p,
                              const vector<char>& target, const vector<char>& alive) {
    int n = (int)radj.size();
    vector<int> cnt(n, 0);  // alive tracks out of u that do not yet lead into the attractor
    for (int v = 0; v < n; ++v)
        if (alive[v])
            for (int u : radj[v])
                if (alive[u]) ++cnt[u];
    vector<char> in(n, 0);
    queue<int> q;
    for (int v = 0; v < n; ++v)
        if (alive[v] && target[v]) in[v] = 1, q.push(v);
    while (!q.empty()) {
        int v = q.front();
        q.pop();
        for (int u : radj[v]) {
            if (!alive[u] || in[u]) continue;
            if (owner[u] == p || --cnt[u] == 0) in[u] = 1, q.push(u);
        }
    }
    return in;
}

vector<int> who_wins(vector<int> a, vector<int> r, vector<int> u, vector<int> v) {
    int n = (int)a.size(), m = (int)u.size();
    vector<vector<int>> radj(n);
    for (int i = 0; i < m; ++i) radj[v[i]].push_back(u[i]);
    vector<char> alive(n, 1);
    while (true) {
        vector<char> target(n, 0), rest(n, 0);
        for (int x = 0; x < n; ++x) target[x] = alive[x] && r[x];
        vector<char> A = attractor(radj, a, 1, target, alive);  // Arezou = 1
        bool any = false;
        for (int x = 0; x < n; ++x)
            if (alive[x] && !A[x]) rest[x] = 1, any = true;
        if (!any) break;
        vector<char> B = attractor(radj, a, 0, rest, alive);  // Borzou = 0
        for (int x = 0; x < n; ++x)
            if (B[x]) alive[x] = 0;
    }
    return vector<int>(alive.begin(), alive.end());
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> a(n), r(n), u(m), v(m);
    for (int i = 0; i < n; ++i) scanf("%d", &a[i]);
    for (int i = 0; i < n; ++i) scanf("%d", &r[i]);
    for (int i = 0; i < m; ++i) scanf("%d %d", &u[i], &v[i]);
    vector<int> w = who_wins(a, r, u, v);
    for (int i = 0; i < n; ++i) printf(i ? " %d" : "%d", w[i]);
    printf("\n");
    return 0;
}
