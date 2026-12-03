// Brute force for CSES 1665 Coding Company: try every division of the coders into teams (restricted growth
// strings: coder i joins one of the teams used so far or starts a new one), add max - min of every team.
// Bell(10) = 115975 divisions, so n <= 10. No sorting, no open groups.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int n, x;
vector<int> t, team;
long long cnt = 0;

void rec(int i, int used) {
    if (i == n) {
        long long pen = 0;
        for (int k = 0; k < used; ++k) {
            int lo = 1000, hi = -1;
            for (int p = 0; p < n; ++p)
                if (team[p] == k) lo = min(lo, t[p]), hi = max(hi, t[p]);
            pen += hi - lo;
        }
        if (pen <= x) cnt++;
        return;
    }
    for (int k = 0; k <= used; ++k) {
        team[i] = k;
        rec(i + 1, max(used, k + 1));
    }
}

int main() {
    cin >> n >> x;
    t.resize(n);
    team.assign(n, 0);
    for (int &v : t) cin >> v;
    rec(0, 0);
    cout << cnt % 1000000007 << '\n';
    return 0;
}
