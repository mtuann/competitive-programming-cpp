// Brute force for CF 1738B Prefix Sum Addicts (n <= 5, |s_i| <= 15): for each test, search nondecreasing
// integer arrays a_1..a_n with values in [-40, 40] (enough here: the tail values are differences of the
// s_i, at most 30 in absolute value, and a feasible first block can be split almost equally) whose prefix
// sums match the given s_{n-k+1..n}. A DP over (position, last value, prefix sum); no formula from the page.
#include <iostream>
#include <set>
#include <vector>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n, k;
        cin >> n >> k;
        vector<long long> s(n + 1, 0);
        vector<bool> known(n + 1, false);
        for (int i = n - k + 1; i <= n; i++) cin >> s[i], known[i] = true;
        const int R = 40;
        set<pair<int, int>> cur = {{-R, 0}};  // (last value, prefix sum) after 0 elements; -R = no bound
        for (int i = 1; i <= n; i++) {
            set<pair<int, int>> nxt;
            for (auto [last, sum] : cur)
                for (int v = last; v <= R; v++) {
                    int ns = sum + v;
                    if (known[i] && ns != s[i]) continue;
                    nxt.insert({v, ns});
                }
            cur.swap(nxt);
        }
        cout << (cur.empty() ? "No" : "Yes") << '\n';
    }
    return 0;
}
