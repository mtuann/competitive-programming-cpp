// Brute force for VN SPOJ VOITSORT, straight from the statement: for each of the k permutations
// starting at pi (std::next_permutation; it stops early if pi runs out of successors), build the
// tree T(pi) recursively (root = the maximum, left / right subtrees from the two sides), list it in
// postorder and test whether that list is 1, 2, ..., n. O(k * n^2): small inputs only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

void postorder(const vector<int> &p, int l, int r, vector<int> &out) {  // the segment p[l..r)
    if (l >= r) return;
    int m = (int)(max_element(p.begin() + l, p.begin() + r) - p.begin());
    postorder(p, l, m, out);
    postorder(p, m + 1, r, out);
    out.push_back(p[m]);
}

int main() {
    int n;
    long long k;
    cin >> n >> k;
    vector<int> p(n);
    for (int &x : p) cin >> x;
    long long count = 0;
    for (long long step = 0; step < k; ++step) {
        vector<int> out;
        postorder(p, 0, n, out);
        bool id = true;
        for (int i = 0; i < n; ++i) id = id && out[i] == i + 1;
        count += id;
        if (!next_permutation(p.begin(), p.end())) break;
    }
    cout << count << '\n';
}
