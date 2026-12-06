// Problem: Distinct Numbers (CSES 1621), std::set version
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1621
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/stl/distinctnumbers/
// Idea: a set stores each value once, so its size after inserting every x_i is the answer.
// Complexity: O(n log n) time (n inserts into a balanced tree), O(d) memory for d distinct values;
//       a tree node per distinct value makes it slower than sort + unique, still far below 1 s.

#include <iostream>
#include <set>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    set<int> seen;
    for (int i = 0; i < n; ++i) {
        int x;
        cin >> x;
        seen.insert(x);                 // a repeated value is ignored
    }
    cout << seen.size() << '\n';
    return 0;
}
