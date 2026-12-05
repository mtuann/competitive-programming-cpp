// Problem: Salary Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1144
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/balanced-bsts/salaryqueries/
// Topic: offline coordinate compression + Fenwick tree
// Idea: read every query first. The only salaries that ever exist are the p_i and the x of the "!" queries:
//       compress them to ranks 1..m and keep cnt[rank] (employees earning that salary) in a Fenwick tree.
//       A change is add(old, -1), add(new, +1); a question [a, b] is the prefix up to the last rank <= b
//       minus the prefix up to the last rank < a (a and b need not be salaries that exist).
// Complexity: O((n + q) log (n + q)) time, O(n + q) memory.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<int> p(n + 1);
    for (int i = 1; i <= n; ++i) cin >> p[i];
    vector<char> type(q);
    vector<int> u(q), v(q);
    vector<int> vals(p.begin() + 1, p.end());
    for (int i = 0; i < q; ++i) {
        cin >> type[i] >> u[i] >> v[i];
        if (type[i] == '!') vals.push_back(v[i]);
    }
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();
    vector<int> bit(m + 1, 0);
    auto add = [&](int i, int d) { for (; i <= m; i += i & -i) bit[i] += d; };
    auto prefix = [&](int i) { int s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; };
    auto rank_of = [&](int s) { return int(lower_bound(vals.begin(), vals.end(), s) - vals.begin()) + 1; };
    auto count_le = [&](int s) { return prefix(int(upper_bound(vals.begin(), vals.end(), s) - vals.begin())); };

    for (int i = 1; i <= n; ++i) add(rank_of(p[i]), 1);
    string out;
    for (int i = 0; i < q; ++i) {
        if (type[i] == '!') {
            add(rank_of(p[u[i]]), -1);    // employee k = u[i] leaves the old salary
            p[u[i]] = v[i];
            add(rank_of(p[u[i]]), 1);
        } else {
            out += to_string(count_le(v[i]) - count_le(u[i] - 1));
            out += '\n';
        }
    }
    cout << out;
    return 0;
}
