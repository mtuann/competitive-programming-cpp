// Problem: Movie Festival (CSES 1629)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1629
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/sorting/moviefestival/
// Idea: interval scheduling. Sort by finish time (start as a tie-break) and take every movie whose start
//       is at least last_finish, the finish of the last movie taken (start == last_finish is allowed).
//       Exchange argument: the compatible movie that finishes first never hurts.
// Complexity: O(n log n) for the sort, O(n) for the scan.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;

    vector<pair<int, int>> movies(n);
    for (auto &[start, finish] : movies) {
        cin >> start >> finish;
    }

    sort(movies.begin(), movies.end(), [](const auto &a, const auto &b) {
        if (a.second != b.second) {
            return a.second < b.second;
        }
        return a.first < b.first;
    });

    int answer = 0;
    int last_finish = 0;
    for (const auto &[start, finish] : movies) {
        if (start >= last_finish) {
            ++answer;
            last_finish = finish;
        }
    }

    cout << answer << '\n';
    return 0;
}
