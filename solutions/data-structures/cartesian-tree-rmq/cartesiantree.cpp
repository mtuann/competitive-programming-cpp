// Problem: Cartesian Tree
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/cartesian_tree
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/cartesian-tree-rmq/cartesiantree/

#include <cstdio>
#include <vector>

using namespace std;

struct CartesianTree {
    int n = 0, root = 0;
    vector<int> par, lc, rc;  // 1-based, 0 = none

    explicit CartesianTree(const vector<int>& a) {  // a[1..n]
        n = static_cast<int>(a.size()) - 1;
        par.assign(n + 1, 0);
        lc.assign(n + 1, 0);
        rc.assign(n + 1, 0);
        vector<int> st;
        st.reserve(n);
        for (int i = 1; i <= n; ++i) {
            int last = 0;
            while (!st.empty() && a[st.back()] > a[i]) {
                last = st.back();
                st.pop_back();
            }
            lc[i] = last;
            if (last) par[last] = i;
            if (!st.empty()) {
                par[i] = st.back();
                rc[st.back()] = i;
            }
            st.push_back(i);
        }
        root = st.empty() ? 0 : st[0];
    }
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<int> a(n + 1, 0);  // a[1..n]; the judge numbers a_0 .. a_{N-1}
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);

    CartesianTree ct(a);

    // Convert once, at the output: vertex i here is vertex i - 1 for the judge; the root is its own parent.
    for (int i = 1; i <= n; ++i) {
        int p = (i == ct.root) ? i : ct.par[i];
        printf("%d%c", p - 1, i < n ? ' ' : '\n');
    }
    return 0;
}
