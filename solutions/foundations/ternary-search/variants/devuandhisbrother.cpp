// Problem: Devu and his Brother (Codeforces 439D), sorting version
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/439/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/ternary-search/devuandhisbrother/
// Convention: 0-based; a sorted ascending, b sorted descending.
// Idea: the k-th smallest a and the k-th largest b must end with a >= b. Pair them: for k = 0, 1, ...
//       while b[k] > a[k], the pair needs b[k] - a[k] operations (meet anywhere between them); once
//       b[k] <= a[k] every later pair is fine too (a grows, b shrinks). The pairs' meeting intervals
//       are nested, so one value x serves all of them and the sum is reachable; each pair needs at
//       least its gap, so the sum is also a lower bound.
// Complexity: O(n log n + m log m) for the sorts, O(min(n, m)) for the sum; no search at all.

#include <algorithm>
#include <functional>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<long long> a(n), b(m);
    for (auto &x : a) cin >> x;
    for (auto &x : b) cin >> x;
    sort(a.begin(), a.end());
    sort(b.begin(), b.end(), greater<long long>());

    long long answer = 0;               // up to 1e5 * 1e9 = 1e14: long long
    for (int k = 0; k < min(n, m) && b[k] > a[k]; ++k) answer += b[k] - a[k];
    cout << answer << '\n';
    return 0;
}
