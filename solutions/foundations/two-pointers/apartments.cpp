// Problem: Apartments (CSES 1084)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1084
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/two-pointers/apartments/
// Convention: 0-based sorted vectors applicants[0..n) and apartments[0..m); i and j walk them.
// Idea: sort both lists. If apartments[j] < applicants[i] - k, apartment j is too small for every
//       remaining applicant: skip it. If apartments[j] > applicants[i] + k, applicant i fits no remaining
//       apartment: skip them. Otherwise match the two. Each step discards one item for good.
// Complexity: O(n log n + m log m) for the sorts, O(n + m) for the scan. applicants[i] + k <= 2e9 fits int.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m, k;
    cin >> n >> m >> k;

    vector<int> applicants(n), apartments(m);
    for (int &value : applicants) {
        cin >> value;
    }
    for (int &value : apartments) {
        cin >> value;
    }

    sort(applicants.begin(), applicants.end());
    sort(apartments.begin(), apartments.end());

    int i = 0;
    int j = 0;
    int matches = 0;
    while (i < n && j < m) {
        if (apartments[j] < applicants[i] - k) {
            ++j;
        } else if (apartments[j] > applicants[i] + k) {
            ++i;
        } else {
            ++matches;
            ++i;
            ++j;
        }
    }

    cout << matches << '\n';
    return 0;
}
