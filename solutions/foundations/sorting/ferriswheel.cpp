// Problem: Ferris Wheel (CSES 1090)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1090
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting/ferriswheel/
// Convention: 0-based sorted vector weights[0..n); left = lightest child not yet placed, right = heaviest.
// Idea: the heaviest remaining child must ride now; pair it with the lightest one if the two fit
//       (weights[left] + weights[right] <= x), otherwise it rides alone. One gondola per step.
// Complexity: O(n log n) for the sort, O(n) for the scan. Pair sums reach 2e9 (still fits in int);
//       long long is used anyway.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long x;
    cin >> n >> x;

    vector<long long> weights(n);
    for (long long &weight : weights) {
        cin >> weight;
    }

    sort(weights.begin(), weights.end());

    int left = 0;
    int right = n - 1;
    int gondolas = 0;

    while (left <= right) {
        if (weights[left] + weights[right] <= x) {
            ++left;
        }
        --right;
        ++gondolas;
    }

    cout << gondolas << '\n';
    return 0;
}
