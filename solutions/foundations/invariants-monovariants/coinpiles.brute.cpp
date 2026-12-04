// Brute force for CSES 1754 Coin Piles: a DP over all states (a, b) up to the largest value in the input,
// trying both moves literally. ok[a][b] = (0, 0) can be reached from (a, b). O(V^2) for values up to V;
// used on small inputs only (it refuses values above 2000).
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int t;
    cin >> t;
    vector<pair<int, int>> q(t);
    int V = 0;
    for (auto &[a, b] : q) {
        cin >> a >> b;
        V = max({V, a, b});
    }
    if (V > 2000) {
        cerr << "brute force: values too large\n";
        return 1;
    }
    vector<vector<char>> ok(V + 1, vector<char>(V + 1, 0));
    for (int a = 0; a <= V; ++a)
        for (int b = 0; b <= V; ++b) {
            if (a == 0 && b == 0) {
                ok[a][b] = 1;
                continue;
            }
            bool left = a >= 1 && b >= 2 && ok[a - 1][b - 2];   // remove 1 left, 2 right
            bool right = a >= 2 && b >= 1 && ok[a - 2][b - 1];  // remove 2 left, 1 right
            ok[a][b] = left || right;
        }
    for (auto [a, b] : q) cout << (ok[a][b] ? "YES" : "NO") << '\n';
    return 0;
}
