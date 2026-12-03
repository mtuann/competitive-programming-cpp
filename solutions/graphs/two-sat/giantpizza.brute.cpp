// Brute force for CSES 1684 Giant Pizza: try all 2^m topping sets (bit i - 1 = topping i included) and print the
// first one that satisfies at least one wish of every family member, or IMPOSSIBLE. O(2^m * n); fine for m <= 16.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<int> x1(n), x2(n);
    vector<bool> g1(n), g2(n);
    for (int i = 0; i < n; ++i) {
        string s1, s2;
        cin >> s1 >> x1[i] >> s2 >> x2[i];
        g1[i] = s1 == "+", g2[i] = s2 == "+";
    }
    for (int mask = 0; mask < (1 << m); ++mask) {
        auto in = [&](int t) { return (mask >> (t - 1) & 1) == 1; };
        bool ok = true;
        for (int i = 0; i < n && ok; ++i) ok = in(x1[i]) == g1[i] || in(x2[i]) == g2[i];
        if (!ok) continue;
        for (int t = 1; t <= m; ++t) cout << (in(t) ? '+' : '-') << (t < m ? ' ' : '\n');
        return 0;
    }
    cout << "IMPOSSIBLE\n";
    return 0;
}
