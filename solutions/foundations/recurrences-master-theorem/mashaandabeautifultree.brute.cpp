// Brute force for Codeforces 1741D - Masha and a Beautiful Tree: choose any subset of the m - 1 inner
// vertices to swap (swapping a vertex twice is useless), build the leaf order, keep the smallest subset
// that gives 1, 2, ..., m. O(2^(m-1) * m log m): only for m <= 8.
#include <iostream>
#include <vector>

using namespace std;

int m;
vector<int> p, order_;

// Inner vertex ids in heap order: the root is 1, children of v are 2v and 2v + 1; leaves are m..2m-1.
void build(int v, unsigned mask, vector<int> &out) {
    if (v >= m) {
        out.push_back(p[v - m]);
        return;
    }
    bool sw = mask >> (v - 1) & 1;
    build(sw ? 2 * v + 1 : 2 * v, mask, out);
    build(sw ? 2 * v : 2 * v + 1, mask, out);
}

int main() {
    int t;
    cin >> t;
    while (t--) {
        cin >> m;
        p.assign(m, 0);
        for (auto &x : p) cin >> x;
        int best = -1;
        for (unsigned mask = 0; mask < (1u << (m - 1)); ++mask) {
            vector<int> leaves;
            build(1, mask, leaves);
            bool sorted = true;
            for (int i = 0; i < m; ++i) sorted &= leaves[i] == i + 1;
            int cnt = __builtin_popcount(mask);
            if (sorted && (best == -1 || cnt < best)) best = cnt;
        }
        cout << best << '\n';
    }
    return 0;
}
