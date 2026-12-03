// Problem: Josephus Problem II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2163
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pbds-order-statistics/josephusproblemii/
// Topic: GNU PBDS ordered set, find_by_order on the children still in the circle
// Idea: keep the children still in the circle in an ordered_set<int>. If the last removal was at
// 0-based rank pos (the next child now has rank pos), skipping k children lands on rank
// (pos + k) % size: remove *find_by_order(that rank). O(n log n). Needs GCC (PBDS).

#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>

#include <iostream>
#include <string>

using namespace std;
using namespace __gnu_pbds;

template <class T>
using ordered_set =
    tree<T, null_type, less<T>, rb_tree_tag, tree_order_statistics_node_update>;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    cin >> n >> k;

    ordered_set<int> alive;
    for (int child = 1; child <= n; ++child) alive.insert(child);

    string out;
    int pos = 0;  // 0-based rank where counting starts
    while (!alive.empty()) {
        pos = (int)((pos + k) % (long long)alive.size());
        auto it = alive.find_by_order(pos);
        out += to_string(*it);
        out += alive.size() == 1 ? '\n' : ' ';
        alive.erase(it);  // the child after it now has rank pos
    }
    cout << out;
    return 0;
}
