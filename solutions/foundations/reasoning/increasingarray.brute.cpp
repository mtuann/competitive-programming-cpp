// Brute force for CSES 1094 Increasing Array: try every repaired array instead of trusting the greedy.
// Search over final arrays b with b_i >= x_i and b_1 <= ... <= b_n, minimising sum (b_i - x_i).
// Only values that appear in x need to be tried: lowering any b_i to the largest input value <= b_i
// keeps b_i >= x_i, keeps b nondecreasing, and does not increase the cost.
// dp[v] = cheapest repair of the prefix so far that ends with value vals[v]. O(n * k^2), k = distinct values.
#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;

    vector<long long> vals = x;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int k = vals.size();

    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(k, 0);  // empty prefix: any "previous value" is allowed, cost 0
    for (int i = 0; i < n; ++i) {
        vector<long long> nd(k, INF);
        for (int v = 0; v < k; ++v) {
            if (vals[v] < x[i]) continue;          // only increases are allowed
            for (int u = 0; u <= v; ++u)           // previous value must be <= this one
                if (dp[u] < INF) nd[v] = min(nd[v], dp[u] + (vals[v] - x[i]));
        }
        dp = nd;
    }
    cout << *min_element(dp.begin(), dp.end()) << '\n';
    return 0;
}
