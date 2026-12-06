// Problem: Sum of Two Values (CSES 1640)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1640
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/sumoftwovalues/
// Convention: values[i] = (value, original 1-based position), sorted by value; left / right are indices
//       into the sorted vector.
// Idea: if values[left] + values[right] < target, no partner of values[left] is left: ++left; if it is
//       larger, values[right] has no partner: --right; on equality print the two original positions.
// Complexity: O(n log n) for the sort, O(n) for the scan. a_i + a_j <= 2e9 still fits int; long long anyway.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long target;
    cin >> n >> target;

    vector<pair<long long, int>> values(n);
    for (int i = 0; i < n; ++i) {
        cin >> values[i].first;
        values[i].second = i + 1;
    }

    sort(values.begin(), values.end());

    int left = 0;
    int right = n - 1;
    while (left < right) {
        long long sum = values[left].first + values[right].first;
        if (sum == target) {
            cout << values[left].second << ' ' << values[right].second << '\n';
            return 0;
        }
        if (sum < target) {
            ++left;
        } else {
            --right;
        }
    }

    cout << "IMPOSSIBLE\n";
    return 0;
}
