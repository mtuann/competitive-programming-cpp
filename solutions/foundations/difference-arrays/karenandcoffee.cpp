// Codeforces 816B - Karen and Coffee: difference array for the recipes, then prefix counts for the questions.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/difference-arrays/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    const int MAXT = 200000;  // temperatures are 1..MAXT
    int n, k, q;
    cin >> n >> k >> q;

    // diff[t] = cover[t] - cover[t-1]; index MAXT + 1 receives the -1 of recipes ending at MAXT.
    vector<int> diff(MAXT + 2, 0);
    for (int i = 0; i < n; ++i) {
        int l, r;
        cin >> l >> r;
        diff[l] += 1;
        diff[r + 1] -= 1;
    }

    // cover[t] = number of recipes recommending t = diff[1] + ... + diff[t].
    // good[t] = number of admissible temperatures among 1..t (prefix sum of the 0/1 indicator).
    vector<int> good(MAXT + 1, 0);
    int cover = 0;
    for (int t = 1; t <= MAXT; ++t) {
        cover += diff[t];
        good[t] = good[t - 1] + (cover >= k ? 1 : 0);
    }

    while (q--) {
        int a, b;
        cin >> a >> b;
        cout << good[b] - good[a - 1] << '\n';
    }
    return 0;
}
