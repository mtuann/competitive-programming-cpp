// Problem: Stick Lengths (CSES 1074)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1074
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/selection-median-finding/sticklengths/
// Convention: 0-based vector p[0..n), rank k = n / 2 (0-based) is a median; std::nth_element selects it.
// Idea: sum |p_i - x| is smallest at any median x; selection finds one in O(n) average, no full sort.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> p(n);
    for (auto &x : p) cin >> x;

    nth_element(p.begin(), p.begin() + n / 2, p.end());  // p[n / 2] = the (n / 2)-th smallest, 0-based
    long long m = p[n / 2];

    long long cost = 0;                                   // up to 2e5 * 1e9 = 2e14: long long
    for (long long x : p) cost += x > m ? x - m : m - x;
    cout << cost << '\n';
    return 0;
}
