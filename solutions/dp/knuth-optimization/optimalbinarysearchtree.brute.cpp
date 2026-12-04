// Brute force for UVa 10304 Optimal Binary Search Tree: try every root of every key range, no table and no
// window (exponential: every BST shape is visited). The cost is computed literally as sum f * depth, with the
// depth counted in edges from the root, independent of the e - W(1, n) shift of the solution. Only for n <= 9.
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

vector<long long> f;

// cheapest sum of f[i] * (depth of key i) over BSTs of keys l..r whose root sits at depth d
long long best(int l, int r, int d) {
    if (l > r) return 0;
    long long res = LLONG_MAX;
    for (int k = l; k <= r; ++k) res = min(res, f[k] * d + best(l, k - 1, d + 1) + best(k + 1, r, d + 1));
    return res;
}

int main() {
    int n;
    while (cin >> n) {
        f.assign(n, 0);
        for (auto &v : f) cin >> v;
        cout << best(0, n - 1, 0) << '\n';
    }
    return 0;
}
