// Codeforces 1915E - Romantic Glasses: negate the even positions, then the subarray condition
// "odd sum = even sum" becomes "two signed prefix sums are equal".
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/reformulation/
#include <iostream>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        // Q[i] = a_1 - a_2 + a_3 - ... (+/- a_i); Q[0] = 0 is the empty prefix.
        // The subarray [l, r] is balanced exactly when Q[r] = Q[l - 1].
        set<long long> seen = {0};
        long long q = 0;
        bool found = false;
        for (int i = 1; i <= n; ++i) {
            long long a;
            cin >> a;
            q += (i % 2 == 1) ? a : -a;  // read every value even after a hit
            if (!found && !seen.insert(q).second) found = true;
        }
        cout << (found ? "YES" : "NO") << '\n';
    }
    return 0;
}
