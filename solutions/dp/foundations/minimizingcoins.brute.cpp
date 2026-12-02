// Brute force for CSES 1634 Minimizing Coins: try every count of every coin value (plain recursion,
// no table). Exponential, but obviously correct; used on inputs with x <= 40.
#include <iostream>
#include <vector>

using namespace std;

const int INF = 1000000000;
int n;
vector<int> c;

int go(int k, int rest) {          // fewest coins from values c[k..n-1] with total exactly rest
    if (rest == 0) return 0;
    if (k == n) return INF;
    int best = INF;
    for (int cnt = 0; (long long)cnt * c[k] <= rest; ++cnt) {
        int sub = go(k + 1, rest - cnt * c[k]);
        if (sub != INF && sub + cnt < best) best = sub + cnt;
    }
    return best;
}

int main() {
    int x;
    cin >> n >> x;
    c.resize(n);
    for (int &v : c) cin >> v;
    int ans = go(0, x);
    cout << (ans == INF ? -1 : ans) << '\n';
    return 0;
}
