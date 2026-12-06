// Problem: 普通平衡树 (Ordinary Balanced Tree)
// Judge: Luogu P3369
// Source URL: https://www.luogu.com.cn/problem/P3369
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/ordinarybalancedtree/
// Topic: GNU PBDS ordered set over (value, id) pairs (needs GCC: pb_ds is a libstdc++ extension)
// Idea: a PBDS tree is a set, so store each copy as (x, id) with a fresh id per insert.
//   op 1: insert (x, id++); op 2: erase the first pair >= (x, INT_MIN) if its value is x;
//   op 3: order_of_key({x, INT_MIN}) + 1 (pairs strictly below every copy of x);
//   op 4: find_by_order(x - 1) (1-based k-th); op 5: the pair just before lower_bound({x, INT_MIN});
//   op 6: upper_bound({x, INT_MAX}) (first value strictly larger than x).
// Complexity: O(n log n), O(n) memory.

#include <ext/pb_ds/assoc_container.hpp>
#include <ext/pb_ds/tree_policy.hpp>

#include <climits>
#include <functional>
#include <iostream>
#include <utility>

using namespace std;
using namespace __gnu_pbds;

using ordered_multiset = tree<pair<int, int>, null_type, less<>, rb_tree_tag, tree_order_statistics_node_update>;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    ordered_multiset s;
    int next_id = 0;
    while (n--) {
        int opt, x;
        cin >> opt >> x;
        if (opt == 1) {
            s.insert({x, next_id++});
        } else if (opt == 2) {
            auto it = s.lower_bound({x, INT_MIN});
            if (it != s.end() && it->first == x) s.erase(it);
        } else if (opt == 3) {
            cout << s.order_of_key({x, INT_MIN}) + 1 << '\n';
        } else if (opt == 4) {
            cout << s.find_by_order(x - 1)->first << '\n';
        } else if (opt == 5) {
            cout << prev(s.lower_bound({x, INT_MIN}))->first << '\n';
        } else {
            cout << s.upper_bound({x, INT_MAX})->first << '\n';
        }
    }
    return 0;
}
