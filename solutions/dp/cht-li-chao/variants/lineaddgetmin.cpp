// Problem: Line Add Get Min (variant: offline Li Chao tree over the query points)
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/line_add_get_min
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/cht-li-chao/lineaddgetmin/
// Read the whole input first, sort the distinct query points p, and build a Li Chao tree
// whose leaves are those points. Every line is active on the whole domain, so each insertion
// walks one root-to-leaf path. O((N + Q) log Q). Values |a * p + b| <= 2e18 fit in long long.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Line {
    long long a, b;
    long long at(long long x) const { return a * x + b; }
};

struct LiChaoMin {
    vector<long long> xs;  // sorted distinct query points
    vector<Line> tree;
    vector<char> has;

    explicit LiChaoMin(vector<long long> points) : xs(std::move(points)) {
        size_t size = 1;
        while (size < xs.size()) size <<= 1;
        tree.assign(2 * size, Line{0, 0});
        has.assign(2 * size, 0);
    }

    void add(Line line) {
        if (xs.empty()) return;
        int node = 1, lo = 0, hi = (int)xs.size() - 1;
        while (true) {
            if (!has[node]) {
                tree[node] = line;
                has[node] = 1;
                return;
            }
            int mid = (lo + hi) / 2;
            bool left_better = line.at(xs[lo]) < tree[node].at(xs[lo]);
            bool mid_better = line.at(xs[mid]) < tree[node].at(xs[mid]);
            if (mid_better) swap(tree[node], line);
            if (lo == hi) return;
            if (left_better != mid_better) {
                node = 2 * node, hi = mid;
            } else {
                node = 2 * node + 1, lo = mid + 1;
            }
        }
    }

    long long query(long long x) const {
        int idx = (int)(lower_bound(xs.begin(), xs.end(), x) - xs.begin());
        int node = 1, lo = 0, hi = (int)xs.size() - 1;
        long long best = tree[1].at(x);  // the root always holds a line once one was added
        while (has[node]) {
            best = min(best, tree[node].at(x));
            if (lo == hi) break;
            int mid = (lo + hi) / 2;
            if (idx <= mid) {
                node = 2 * node, hi = mid;
            } else {
                node = 2 * node + 1, lo = mid + 1;
            }
        }
        return best;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<Line> initial(n);
    for (auto& line : initial) cin >> line.a >> line.b;

    vector<int> type(q);
    vector<Line> added(q);
    vector<long long> point(q);
    vector<long long> xs;
    for (int i = 0; i < q; i++) {
        cin >> type[i];
        if (type[i] == 0) {
            cin >> added[i].a >> added[i].b;
        } else {
            cin >> point[i];
            xs.push_back(point[i]);
        }
    }
    sort(xs.begin(), xs.end());
    xs.erase(unique(xs.begin(), xs.end()), xs.end());

    LiChaoMin tree(xs);
    for (const auto& line : initial) tree.add(line);
    for (int i = 0; i < q; i++) {
        if (type[i] == 0) {
            tree.add(added[i]);
        } else {
            cout << tree.query(point[i]) << '\n';
        }
    }
    return 0;
}
