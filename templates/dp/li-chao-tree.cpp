// Template: Li Chao tree (minimum), with segment insertion and merging
// Signal: the transition becomes min_j(m_j * x_i + b_j), with online line insertion
// and online point queries over a known integer x-domain; a line may be active on [l, r] only;
// or a tree DP keeps one Li Chao tree per subtree and merges the children's trees.
// Assumes: integer x in [x_low, x_high] (closed ranges everywhere); minimum only.
// Querying an empty tree returns +INF (LLONG_MAX), so treat that case explicitly if it matters.
// Exposes: LiChaoMin(x_low, x_high), add_line(m, b), add_segment(l, r, m, b), query(x), all on tree 0;
//   for many trees over one node pool: new_tree(), the same calls with a last argument `tree`,
//   and merge(a, b) (moves every line of tree b into tree a; b must not be used afterwards).
// Complexity: O(log C) per add_line/query, O(log^2 C) per add_segment, where C = x_high - x_low + 1;
//   all insertions and merges together cost O(L log C + T) for L inserted lines and T trees
//   (each step pushes one line one level deeper).
// Main trap: using Li Chao before checking for a lighter monotone-hull route, or forgetting
// that the x-domain must cover every query point.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/cht-li-chao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/cht-li-chao/monstergame2/

#include <algorithm>
#include <cstdint>
#include <deque>
#include <iostream>
#include <limits>

using namespace std;

struct LiChaoMin {
    struct Line {
        long long m = 0;
        long long b = 0;
        bool empty = true;

        __int128 eval(long long x) const {
            return static_cast<__int128>(m) * x + b;
        }
    };

    struct Node {
        Line line;
        int left = -1;
        int right = -1;
    };

    static constexpr __int128 INF128 = (static_cast<__int128>(1) << 120);
    static constexpr long long INF = numeric_limits<long long>::max();

    long long x_low;
    long long x_high;
    deque<Node> nodes;

    LiChaoMin(long long x_low, long long x_high) : x_low(x_low), x_high(x_high) {
        nodes.push_back(Node());  // tree 0
    }

    int new_tree() {
        return new_node();
    }

    void add_line(long long m, long long b, int tree = 0) {
        add_line(tree, x_low, x_high, make_line(m, b));
    }

    // The line y = m*x + b, active only for x in [l, r] (clipped to the domain).
    void add_segment(long long l, long long r, long long m, long long b, int tree = 0) {
        l = max(l, x_low);
        r = min(r, x_high);
        if (l <= r) {
            add_segment(tree, x_low, x_high, l, r, make_line(m, b));
        }
    }

    // Moves every line of tree b into tree a and returns a.
    int merge(int a, int b) {
        return merge(a, b, x_low, x_high);
    }

    long long query(long long x, int tree = 0) const {
        __int128 ans = query(tree, x_low, x_high, x);
        return ans >= INF128 / 2 ? INF : static_cast<long long>(ans);
    }

private:
    static Line make_line(long long m, long long b) {
        Line line;
        line.m = m;
        line.b = b;
        line.empty = false;
        return line;
    }

    int new_node() {
        nodes.push_back(Node());  // a deque keeps references to other nodes valid
        return static_cast<int>(nodes.size()) - 1;
    }

    void add_line(int idx, long long l, long long r, Line line) {
        Node& node = nodes[idx];
        if (node.line.empty) {
            node.line = line;
            return;
        }

        long long mid = l + (r - l) / 2;
        bool left_better = line.eval(l) < node.line.eval(l);
        bool mid_better = line.eval(mid) < node.line.eval(mid);

        if (mid_better) {
            swap(line, node.line);
        }
        if (l == r || line.empty) {
            return;
        }

        if (left_better != mid_better) {
            if (node.left == -1) {
                node.left = new_node();
            }
            add_line(node.left, l, mid, line);
        } else {
            if (node.right == -1) {
                node.right = new_node();
            }
            add_line(node.right, mid + 1, r, line);
        }
    }

    // Descend to the O(log C) canonical nodes of [ql, qr]; insert the line there as usual.
    void add_segment(int idx, long long l, long long r, long long ql, long long qr, Line line) {
        if (ql <= l && r <= qr) {
            add_line(idx, l, r, line);
            return;
        }
        long long mid = l + (r - l) / 2;
        if (ql <= mid) {
            if (nodes[idx].left == -1) {
                int child = new_node();
                nodes[idx].left = child;
            }
            add_segment(nodes[idx].left, l, mid, ql, qr, line);
        }
        if (qr > mid) {
            if (nodes[idx].right == -1) {
                int child = new_node();
                nodes[idx].right = child;
            }
            add_segment(nodes[idx].right, mid + 1, r, ql, qr, line);
        }
    }

    // Both a and b cover [l, r]: merge the children, then insert b's line into node a.
    int merge(int a, int b, long long l, long long r) {
        if (a == -1 || b == -1) {
            return a == -1 ? b : a;
        }
        if (l < r) {
            long long mid = l + (r - l) / 2;
            int left = merge(nodes[a].left, nodes[b].left, l, mid);
            int right = merge(nodes[a].right, nodes[b].right, mid + 1, r);
            nodes[a].left = left;
            nodes[a].right = right;
        }
        if (!nodes[b].line.empty) {
            add_line(a, l, r, nodes[b].line);
        }
        return a;
    }

    __int128 query(int idx, long long l, long long r, long long x) const {
        if (idx == -1) {
            return INF128;
        }
        const Node& node = nodes[idx];
        __int128 ans = node.line.empty ? INF128 : node.line.eval(x);
        if (l == r) {
            return ans;
        }
        long long mid = l + (r - l) / 2;
        if (x <= mid) {
            return min(ans, query(node.left, l, mid, x));
        }
        return min(ans, query(node.right, mid + 1, r, x));
    }
};

int main() {
    LiChaoMin hull(-10, 10);
    hull.add_line(2, 3);    // y = 2x + 3
    hull.add_line(-1, 10);  // y = -x + 10
    cout << hull.query(4) << '\n';  // min(11, 6) = 6
    hull.add_segment(5, 7, 0, -1);  // y = -1 on [5, 7] only
    cout << hull.query(4) << ' ' << hull.query(6) << '\n';  // 6 -1

    int t = hull.new_tree();
    hull.add_line(-3, 0, t);  // y = -3x in tree t
    hull.merge(0, t);         // tree 0 now holds all four lines
    cout << hull.query(4) << '\n';  // min(11, 6, -12) = -12
    return 0;
}
