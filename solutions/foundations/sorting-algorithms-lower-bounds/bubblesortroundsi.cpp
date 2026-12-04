// Problem: Bubble Sort Rounds I (CSES 3151)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/3151
// Note: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/sorting-algorithms-lower-bounds/#bubble-sort-and-insertion-sort-cost-in-inversions
// Convention: 0-based positions; pos[i] = the place of the i-th input value in a STABLE sort.
// Idea: a round moves every value that has a greater value in front of it one step left, so the
//       answer is max over values of #(greater values before it) = max_i (i - pos[i]) (proof on the page).

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> x(n), order(n);
    for (auto &v : x) cin >> v;
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [&](int a, int b) { return x[a] < x[b]; });
    int rounds = 0;
    for (int p = 0; p < n; ++p) rounds = max(rounds, order[p] - p);  // order[p] = input index i, p = pos[i]
    cout << rounds << '\n';
    return 0;
}
