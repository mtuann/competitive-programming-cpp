// Problem: Distinct Numbers (CSES 1621)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1621
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/stl/distinctnumbers/
// Idea: sort, so equal values become neighbors; unique keeps one value per block of equal values and
//       returns the new logical end; the answer is unique_end - values.begin().
// Complexity: O(n log n) for the sort, O(n) for unique; O(n) memory.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    vector<int> values(n);
    for (int &value : values) {
        cin >> value;
    }

    sort(values.begin(), values.end());
    auto unique_end = unique(values.begin(), values.end());
    cout << (unique_end - values.begin()) << '\n';

    return 0;
}
